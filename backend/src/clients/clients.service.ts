import { Injectable } from '@nestjs/common';
import type { Client } from '../generated/prisma/client.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { UpdateClientDto } from './dto/update-client.dto.js';

/**
 * BigInt нельзя отдать в JSON (JSON.stringify падает),
 * поэтому telegramUserId наружу отдаём строкой.
 */
export function serializeClient<T extends Pick<Client, 'telegramUserId'>>(
  client: T,
) {
  return {
    ...client,
    telegramUserId: client.telegramUserId?.toString() ?? null,
  };
}

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateClientDto) {
    const client = await this.prisma.client.create({ data: this.toData(dto) });
    return serializeClient(client);
  }

  // Простой список. Фильтры, поиск и пагинация — на этапе 4
  async findAll() {
    const clients = await this.prisma.client.findMany({
      orderBy: { createdAt: 'desc' },
      include: {
        manager: { select: { id: true, name: true } },
        _count: { select: { orders: true } },
      },
    });
    return clients.map(serializeClient);
  }

  // findUniqueOrThrow: если клиента нет, Prisma бросит ошибку P2025 → фильтр превратит её в 404
  async findOne(id: number) {
    const client = await this.prisma.client.findUniqueOrThrow({
      where: { id },
      include: {
        manager: { select: { id: true, name: true } },
        orders: { orderBy: { createdAt: 'desc' } },
      },
    });
    return serializeClient(client);
  }

  async update(id: number, dto: UpdateClientDto) {
    const client = await this.prisma.client.update({
      where: { id },
      data: this.toData(dto),
    });
    return serializeClient(client);
  }

  // Заказы клиента удалятся вместе с ним (onDelete: Cascade в схеме)
  async remove(id: number) {
    await this.prisma.client.delete({ where: { id } });
  }

  private toData<T extends UpdateClientDto>({ telegramUserId, ...rest }: T) {
    return {
      ...rest,
      ...(telegramUserId !== undefined && {
        telegramUserId: BigInt(telegramUserId),
      }),
    } as Omit<T, 'telegramUserId'> & { telegramUserId?: bigint };
  }
}
