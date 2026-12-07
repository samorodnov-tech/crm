import { sameSecret } from './leads-key.guard.js';
import { parseContact } from './leads.service.js';

describe('parseContact', () => {
  it.each([
    ['anna@example.com', { email: 'anna@example.com' }],
    ['@anna_coffee', { telegram: '@anna_coffee' }],
    ['+7 (912) 345-67-89', { phone: '+7 (912) 345-67-89' }],
    ['  89123456789 ', { phone: '89123456789' }],
    ['пишите в вк', {}],
  ])('%s', (input, expected) => {
    expect(parseContact(input)).toEqual(expected);
  });
});

describe('sameSecret', () => {
  it('сравнивает ключи разной длины без ошибки', () => {
    expect(sameSecret('key', 'key')).toBe(true);
    expect(sameSecret('key', 'key-longer')).toBe(false);
    expect(sameSecret('', 'key')).toBe(false);
  });
});
