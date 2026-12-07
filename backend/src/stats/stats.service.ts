import { Injectable } from '@nestjs/common';
import type { AuthUser } from '../auth/auth.types.js';
import { clientScope } from '../clients/clients.service.js';
import { Prisma } from '../generated/prisma/client.js';
import { OrderStatus, Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';

/** Заказы «в работе»: ещё не сданы и не отменены */
export const ACTIVE_STATUSES: OrderStatus[] = [
  OrderStatus.NEW,
  OrderStatus.NEGOTIATION,
  OrderStatus.IN_PROGRESS,
];

export interface MonthRow {
  month: string;
  orders: number;
  revenue: number;
}

@Injectable()
export class StatsService {
  constructor(private readonly prisma: PrismaService) {}

  /** Всё для дашборда одним запросом. Менеджер видит цифры только по своим заказам */
  async dashboard(user: AuthUser, months = 6) {
    const scope = clientScope(user); // { managerId } для менеджера, {} для админа
    const done = { ...scope, status: OrderStatus.DONE };

    // Независимые запросы идут к базе параллельно
    const [
      clients,
      orders,
      active,
      revenue,
      cancelled,
      byStatus,
      byService,
      bySource,
      monthly,
      byManager,
    ] = await Promise.all([
      this.prisma.client.count({ where: scope }),
      this.prisma.order.count({ where: scope }),
      this.prisma.order.aggregate({
        where: { ...scope, status: { in: ACTIVE_STATUSES } },
        _count: true,
        _sum: { budget: true },
      }),
      this.prisma.order.aggregate({
        where: done,
        _count: true,
        _sum: { budget: true },
        _avg: { budget: true },
      }),
      this.prisma.order.count({
        where: { ...scope, status: OrderStatus.CANCELLED },
      }),
      this.prisma.order.groupBy({
        by: ['status'],
        where: scope,
        _count: true,
        _sum: { budget: true },
      }),
      this.prisma.order.groupBy({
        by: ['service'],
        where: scope,
        _count: true,
        _sum: { budget: true },
      }),
      this.prisma.client.groupBy({
        by: ['source'],
        where: scope,
        _count: true,
      }),
      this.monthly(user, months),
      user.role === Role.ADMIN
        ? this.prisma.order.groupBy({
            by: ['managerId'],
            where: done,
            _count: true,
            _sum: { budget: true },
          })
        : Promise.resolve([]),
    ]);

    const closed = revenue._count + cancelled;
    const managers = await this.prisma.user.findMany({
      where: {
        id: {
          in: byManager
            .map((m) => m.managerId)
            .filter((id): id is number => id !== null),
        },
      },
      select: { id: true, name: true },
    });

    return {
      totals: {
        clients,
        orders,
        activeOrders: active._count,
        pipeline: active._sum.budget ?? 0, // сколько денег «в воронке»
        revenue: revenue._sum.budget ?? 0, // сумма сданных заказов
        averageCheck: Math.round(revenue._avg.budget ?? 0),
        // Конверсия: какая доля закрытых заказов закончилась сдачей, а не отказом
        conversion: closed ? Math.round((revenue._count / closed) * 100) : 0,
      },
      byStatus: byStatus.map((s) => ({
        status: s.status,
        count: s._count,
        budget: s._sum.budget ?? 0,
      })),
      byService: byService
        .map((s) => ({
          service: s.service,
          count: s._count,
          budget: s._sum.budget ?? 0,
        }))
        .sort((a, b) => b.count - a.count),
      bySource: bySource
        .map((s) => ({ source: s.source, count: s._count }))
        .sort((a, b) => b.count - a.count),
      monthly,
      topManagers: byManager
        .map((m) => ({
          managerId: m.managerId,
          name:
            managers.find((u) => u.id === m.managerId)?.name ?? 'Без менеджера',
          orders: m._count,
          revenue: m._sum.budget ?? 0,
        }))
        .sort((a, b) => b.revenue - a.revenue),
    };
  }

  /**
   * Новые заказы и выручка по месяцам. Здесь сырой SQL: Prisma не умеет группировать по месяцу.
   * generate_series даёт все месяцы подряд, поэтому пустой месяц вернётся с нулями, а не пропадёт с графика.
   */
  private monthly(user: AuthUser, months: number): Promise<MonthRow[]> {
    // Prisma.sql подставляет значения как параметры запроса: SQL-инъекция невозможна
    const onlyMine =
      user.role === Role.ADMIN
        ? Prisma.empty
        : Prisma.sql`AND o."managerId" = ${user.sub}`;
    return this.prisma.$queryRaw<MonthRow[]>`
      SELECT
        to_char(m.month, 'YYYY-MM') AS month,
        (SELECT count(*) FROM "Order" o
          WHERE date_trunc('month', o."createdAt") = m.month ${onlyMine})::int AS orders,
        (SELECT coalesce(sum(o.budget), 0) FROM "Order" o
          WHERE o.status = 'DONE' AND date_trunc('month', o."completedAt") = m.month ${onlyMine})::int AS revenue
      FROM generate_series(
        date_trunc('month', now()) - make_interval(months => ${months - 1}),
        date_trunc('month', now()),
        interval '1 month'
      ) AS m(month)
      ORDER BY m.month`;
  }
}
