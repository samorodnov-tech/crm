import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { paginate, pageArgs } from '../common/pagination.js';
import type { Prisma } from '../generated/prisma/client.js';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { Client } from '../generated/prisma/client.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { ListClientsDto } from './dto/list-clients.dto.js';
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

/** Админ видит всех клиентов, менеджер — только своих */
export function clientScope(user: AuthUser): { managerId?: number } {
  return user.role === Role.ADMIN ? {} : { managerId: user.sub };
}

@Injectable()
export class ClientsService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateClientDto, user: AuthUser) {
    const data = this.toData(dto, user);
    // Менеджер, создавая клиента без ответственного, становится ответственным сам
    if (user.role === Role.MANAGER) data.managerId ??= user.sub;
    const client = await this.prisma.client.create({ data });
    return serializeClient(client);
  }

  // Простой список. Фильтры, поиск и пагинация — на этапе 4
  async findAll(query: ListClientsDto, user: AuthUser) {
    const contains = query.search
      ? { contains: query.search, mode: 'insensitive' as const }
      : undefined;
    const where: Prisma.ClientWhereInput = {
      source: query.source && { in: query.source },
      managerId: query.managerId,
      // Поиск по имени, компании, email, телефону и Telegram
      OR: contains && [
        { name: contains },
        { company: contains },
        { email: contains },
        { phone: contains },
        { telegram: contains },
      ],
      ...clientScope(user),
    };
    const [clients, total] = await this.prisma.$transaction([
      this.prisma.client.findMany({
        where,
        orderBy: [{ [query.sortBy]: query.sortOrder }, { id: 'desc' }],
        include: {
          manager: { select: { id: true, name: true } },
          _count: { select: { orders: true } },
        },
        ...pageArgs(query),
      }),
      this.prisma.client.count({ where }),
    ]);
    return paginate(clients.map(serializeClient), total, query);
  }

  // Чужой клиент для менеджера выглядит как несуществующий → 404 (не раскрываем, что он есть)
  async findOne(id: number, user: AuthUser) {
    const client = await this.prisma.client.findFirstOrThrow({
      where: { id, ...clientScope(user) },
      include: {
        manager: { select: { id: true, name: true } },
        orders: { orderBy: { createdAt: 'desc' } },
      },
    });
    return serializeClient(client);
  }

  async update(id: number, dto: UpdateClientDto, user: AuthUser) {
    const client = await this.prisma.client.update({
      where: { id, ...clientScope(user) },
      data: this.toData(dto, user),
    });
    return serializeClient(client);
  }

  // Заказы клиента удалятся вместе с ним (onDelete: Cascade в схеме). Доступно только админу
  async remove(id: number) {
    await this.prisma.client.delete({ where: { id } });
  }

  private toData({ telegramUserId, ...rest }: UpdateClientDto, user: AuthUser) {
    // Менеджер не может передать клиента другому менеджеру — это решает админ
    if (
      user.role === Role.MANAGER &&
      rest.managerId !== undefined &&
      rest.managerId !== user.sub
    ) {
      throw new BadRequestException(
        'Менеджер может назначить ответственным только себя',
      );
    }
    return {
      ...rest,
      ...(telegramUserId !== undefined && {
        telegramUserId: BigInt(telegramUserId),
      }),
    } as Omit<CreateClientDto, 'telegramUserId'> & { telegramUserId?: bigint };
  }
}
