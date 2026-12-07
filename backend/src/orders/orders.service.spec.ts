import type { AuthUser } from '../auth/auth.types.js';
import { OrderStatus, Role } from '../generated/prisma/enums.js';
import { ListOrdersDto } from './dto/list-orders.dto.js';
import { buildOrderWhere, completedAtFor } from './orders.service.js';

const admin: AuthUser = { sub: 1, email: 'a@a', name: 'A', role: Role.ADMIN };
const manager: AuthUser = {
  sub: 7,
  email: 'm@m',
  name: 'M',
  role: Role.MANAGER,
};
const query = (q: Partial<ListOrdersDto>) =>
  Object.assign(new ListOrdersDto(), q);

describe('buildOrderWhere', () => {
  it('без параметров у админа нет ограничений', () => {
    const where = buildOrderWhere(query({}), admin);
    expect(Object.values(where).every((v) => v === undefined)).toBe(true);
  });

  it('менеджер всегда ограничен своими заказами, даже если просит чужие', () => {
    expect(buildOrderWhere(query({ managerId: 1 }), manager).managerId).toBe(7);
  });

  it('dateTo включает весь день', () => {
    const where = buildOrderWhere(query({ dateTo: '2026-11-30' }), admin);
    expect(where.createdAt).toEqual({
      gte: undefined,
      lt: new Date('2026-12-01'),
    });
  });

  it('поиск идёт по заказу, имени клиента и компании', () => {
    expect(buildOrderWhere(query({ search: 'кофе' }), admin).OR).toHaveLength(
      3,
    );
  });
});

describe('completedAtFor', () => {
  it.each([
    [undefined, OrderStatus.NEW, undefined, 'статус не меняли'],
    [OrderStatus.IN_PROGRESS, OrderStatus.DONE, null, 'вернули из DONE'],
    [
      OrderStatus.DONE,
      OrderStatus.DONE,
      undefined,
      'уже был DONE: дату не трогаем',
    ],
  ])('%s из %s → %s (%s)', (next, current, expected) => {
    expect(completedAtFor(next, current)).toBe(expected);
  });

  it('перевод в DONE ставит текущую дату', () => {
    expect(
      completedAtFor(OrderStatus.DONE, OrderStatus.IN_PROGRESS),
    ).toBeInstanceOf(Date);
  });
});
