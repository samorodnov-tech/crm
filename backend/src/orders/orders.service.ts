import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { clientScope, serializeClient } from '../clients/clients.service.js';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { UpdateOrderDto } from './dto/update-order.dto.js';

// Что подтягиваем вместе с заказом: имя клиента и менеджера, без лишних полей
const orderInclude = {
  client: {
    select: { id: true, name: true, company: true, telegramUserId: true },
  },
  manager: { select: { id: true, name: true } },
} as const;

type OrderWithRelations = { client: { telegramUserId: bigint | null } };
const serializeOrder = <T extends OrderWithRelations>(order: T) => ({
  ...order,
  client: serializeClient(order.client),
});

/** Админ видит все заказы, менеджер — только свои */
const orderScope = (user: AuthUser): { managerId?: number } =>
  user.role === Role.ADMIN ? {} : { managerId: user.sub };

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto, user: AuthUser) {
    await this.checkAccess(dto, user);
    // Менеджер без явного ответственного становится ответственным сам
    const { managerId, ...rest } = dto;
    const data = {
      ...rest,
      managerId:
        managerId ?? (user.role === Role.MANAGER ? user.sub : undefined),
    };
    const order = await this.prisma.order.create({
      data,
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  // Простой список. Фильтры, поиск и пагинация — на этапе 4
  async findAll(user: AuthUser) {
    const orders = await this.prisma.order.findMany({
      where: orderScope(user),
      orderBy: { createdAt: 'desc' },
      include: orderInclude,
    });
    return orders.map(serializeOrder);
  }

  async findOne(id: number, user: AuthUser) {
    const order = await this.prisma.order.findFirstOrThrow({
      where: { id, ...orderScope(user) },
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  async update(id: number, dto: UpdateOrderDto, user: AuthUser) {
    await this.checkAccess(dto, user);
    const order = await this.prisma.order.update({
      where: { id, ...orderScope(user) },
      data: dto,
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  async remove(id: number) {
    await this.prisma.order.delete({ where: { id } });
  }

  /** Менеджер работает только со своими клиентами и не назначает заказы другим */
  private async checkAccess(dto: UpdateOrderDto, user: AuthUser) {
    if (user.role === Role.ADMIN) return;
    if (dto.managerId !== undefined && dto.managerId !== user.sub) {
      throw new BadRequestException(
        'Менеджер может назначить ответственным только себя',
      );
    }
    if (dto.clientId !== undefined) {
      const client = await this.prisma.client.findFirst({
        where: { id: dto.clientId, ...clientScope(user) },
      });
      if (!client)
        throw new BadRequestException('Клиент не найден среди ваших клиентов');
    }
  }
}
