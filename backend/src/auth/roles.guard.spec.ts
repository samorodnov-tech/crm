import { ExecutionContext, ForbiddenException } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Role } from '../generated/prisma/enums.js';
import { RolesGuard } from './roles.guard.js';

function contextFor(role?: Role) {
  return {
    getHandler: () => undefined,
    getClass: () => undefined,
    switchToHttp: () => ({
      getRequest: () => ({ user: role ? { role } : undefined }),
    }),
  } as unknown as ExecutionContext;
}

describe('RolesGuard', () => {
  const reflector = new Reflector();
  const guard = new RolesGuard(reflector);

  it('без @Roles пускает всех', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue(undefined);
    expect(guard.canActivate(contextFor(Role.MANAGER))).toBe(true);
  });

  it('@Roles(ADMIN): админа пускает, менеджеру 403', () => {
    vi.spyOn(reflector, 'getAllAndOverride').mockReturnValue([Role.ADMIN]);
    expect(guard.canActivate(contextFor(Role.ADMIN))).toBe(true);
    expect(() => guard.canActivate(contextFor(Role.MANAGER))).toThrow(
      ForbiddenException,
    );
  });
});
