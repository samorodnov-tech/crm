import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { serializeClient } from '../clients/clients.service.js';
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

@Injectable()
export class OrdersService {
  constructor(private readonly prisma: PrismaService) {}

  async create(dto: CreateOrderDto) {
    const order = await this.prisma.order.create({
      data: dto,
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  // Простой список. Фильтры, поиск и пагинация — на этапе 4
  async findAll() {
    const orders = await this.prisma.order.findMany({
      orderBy: { createdAt: 'desc' },
      include: orderInclude,
    });
    return orders.map(serializeOrder);
  }

  async findOne(id: number) {
    const order = await this.prisma.order.findUniqueOrThrow({
      where: { id },
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  async update(id: number, dto: UpdateOrderDto) {
    const order = await this.prisma.order.update({
      where: { id },
      data: dto,
      include: orderInclude,
    });
    return serializeOrder(order);
  }

  async remove(id: number) {
    await this.prisma.order.delete({ where: { id } });
  }
}
