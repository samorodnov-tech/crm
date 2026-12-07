import { BadRequestException, Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { clientScope, serializeClient } from '../clients/clients.service.js';
import { paginate, pageArgs } from '../common/pagination.js';
import type { Prisma } from '../generated/prisma/client.js';
import { OrderStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateOrderDto } from './dto/create-order.dto.js';
import { ListOrdersDto } from './dto/list-orders.dto.js';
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

const DAY = 24 * 60 * 60 * 1000;

/**
 * Дату сдачи ставит сервер, а не клиент API.
 * Перевели в DONE — запомнили «сейчас»; уже был DONE — не трогаем; вернули из DONE — стираем.
 */
export function completedAtFor(
  next: OrderStatus | undefined,
  current: OrderStatus,
) {
  if (next === undefined) return undefined;
  if (next !== OrderStatus.DONE) return null;
  return current === OrderStatus.DONE ? undefined : new Date();
}

/** Собираем условие WHERE из параметров запроса. Пустые параметры просто не попадают в условие */
export function buildOrderWhere(
  q: ListOrdersDto,
  user: AuthUser,
): Prisma.OrderWhereInput {
  const contains = q.search
    ? { contains: q.search, mode: 'insensitive' as const }
    : undefined;
  return {
    status: q.status && { in: q.status },
    service: q.service && { in: q.service },
    clientId: q.clientId,
    managerId: q.managerId,
    createdAt:
      q.dateFrom || q.dateTo
        ? {
            gte: q.dateFrom ? new Date(q.dateFrom) : undefined,
            // dateTo включительно: всё, что раньше начала следующего дня
            lt: q.dateTo
              ? new Date(new Date(q.dateTo).getTime() + DAY)
              : undefined,
          }
        : undefined,
    // Поиск по названию заказа, имени клиента и компании
    OR: contains && [
      { title: contains },
      { client: { name: contains } },
      { client: { company: contains } },
    ],
    // Ограничение менеджера последним: его managerId перекрывает фильтр из запроса
    ...orderScope(user),
  };
}

function buildOrderSort(
  q: ListOrdersDto,
): Prisma.OrderOrderByWithRelationInput[] {
  // У бюджета и дедлайна бывают пустые значения: отправляем их в конец списка
  const primary =
    q.sortBy === 'budget' || q.sortBy === 'deadline'
      ? { [q.sortBy]: { sort: q.sortOrder, nulls: 'last' as const } }
      : { [q.sortBy]: q.sortOrder };
  // Второй ключ по id: при одинаковых значениях порядок стабилен между страницами
  return [primary, { id: 'desc' }];
}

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
      completedAt: rest.status === OrderStatus.DONE ? new Date() : undefined,
    };
    const order = await this.prisma.order.create({
      data,
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  // Простой список. Фильтры, поиск и пагинация — на этапе 4
  async findAll(query: ListOrdersDto, user: AuthUser) {
    const where = buildOrderWhere(query, user);
    // Список и общее количество — двумя запросами в одной транзакции,
    // чтобы цифры не разъехались, если кто-то добавит заказ между ними
    const [orders, total] = await this.prisma.$transaction([
      this.prisma.order.findMany({
        where,
        orderBy: buildOrderSort(query),
        include: orderInclude,
        ...pageArgs(query),
      }),
      this.prisma.order.count({ where }),
    ]);
    return paginate(orders.map(serializeOrder), total, query);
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
    // Сначала находим заказ в зоне видимости пользователя: чужой → 404
    const current = await this.prisma.order.findFirstOrThrow({
      where: { id, ...orderScope(user) },
      select: { status: true },
    });
    const order = await this.prisma.order.update({
      where: { id },
      data: Object.assign({}, dto, {
        completedAt: completedAtFor(dto.status, current.status),
      }),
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
