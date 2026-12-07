import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { JwtService } from '@nestjs/jwt';
import type { Request } from 'express';
import type { AuthUser } from './auth.types.js';
import { IS_PUBLIC_KEY } from './decorators.js';

/**
 * «Охранник» на входе: срабатывает перед каждым запросом.
 * Пропускает, только если в заголовке Authorization: Bearer <токен> лежит валидный JWT.
 */
@Injectable()
export class JwtAuthGuard implements CanActivate {
  constructor(
    private readonly jwt: JwtService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (isPublic) return true;

    const request = context
      .switchToHttp()
      .getRequest<Request & { user?: AuthUser }>();
    const [type, token] = request.headers.authorization?.split(' ') ?? [];
    if (type !== 'Bearer' || !token)
      throw new UnauthorizedException(
        'Нужен вход: заголовок Authorization: Bearer <токен>',
      );

    try {
      // verifyAsync проверяет подпись секретом и срок действия
      request.user = await this.jwt.verifyAsync<AuthUser>(token);
    } catch {
      throw new UnauthorizedException(
        'Токен недействителен или истёк, войдите заново',
      );
    }
    return true;
  }
}
