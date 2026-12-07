import {
  createParamDecorator,
  ExecutionContext,
  SetMetadata,
} from '@nestjs/common';
import type { Role } from '../generated/prisma/enums.js';
import type { AuthUser } from './auth.types.js';

export const IS_PUBLIC_KEY = 'isPublic';
export const ROLES_KEY = 'roles';

/** Открыть эндпоинт без входа (по умолчанию всё закрыто) */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);

/** Пустить только пользователей с этими ролями */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);

/** Достать текущего пользователя в контроллере: method(@CurrentUser() user: AuthUser) */
export const CurrentUser = createParamDecorator(
  (_data: unknown, ctx: ExecutionContext): AuthUser =>
    ctx.switchToHttp().getRequest<{ user: AuthUser }>().user,
);
