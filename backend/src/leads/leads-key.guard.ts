import {
  CanActivate,
  ExecutionContext,
  Injectable,
  ServiceUnavailableException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { createHash, timingSafeEqual } from 'node:crypto';

/**
 * Пускает только того, кто знает ключ приёма заявок (заголовок X-Api-Key).
 * Это не вход человека, а доступ для другой программы — Telegram-бота студии.
 */
@Injectable()
export class LeadsKeyGuard implements CanActivate {
  constructor(private readonly config: ConfigService) {}

  canActivate(context: ExecutionContext): boolean {
    const expected = this.config.get<string>('LEADS_API_KEY');
    if (!expected) {
      throw new ServiceUnavailableException('Приём заявок не настроен');
    }
    const request = context
      .switchToHttp()
      .getRequest<{ headers: Record<string, string | undefined> }>();
    const given = request.headers['x-api-key'] ?? '';
    if (!sameSecret(given, expected)) {
      throw new UnauthorizedException('Неверный ключ приёма заявок');
    }
    return true;
  }
}

/**
 * Сравнение за одинаковое время: обычное === выходит на первом несовпавшем символе,
 * и по скорости ответа можно подбирать ключ по букве. Хэши уравнивают длину строк
 */
export function sameSecret(a: string, b: string): boolean {
  const hash = (value: string) => createHash('sha256').update(value).digest();
  return timingSafeEqual(hash(a), hash(b));
}
