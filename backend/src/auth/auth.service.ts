import {
  ForbiddenException,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import bcrypt from 'bcryptjs';
import type { User } from '../generated/prisma/client.js';
import { Role } from '../generated/prisma/enums.js';
import { PrismaService } from '../prisma/prisma.service.js';
import type { AuthUser } from './auth.types.js';
import { LoginDto } from './dto/login.dto.js';

/** Демо-аккаунты из prisma/seed.ts */
export const DEMO_ACCOUNTS: Record<Role, string> = {
  ADMIN: 'admin@demo.crm',
  MANAGER: 'anna@demo.crm',
};

@Injectable()
export class AuthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {}

  async login({ email, password }: LoginDto) {
    const user = await this.prisma.user.findUnique({
      where: { email: email.toLowerCase() },
    });
    // Одинаковый ответ для «нет такого email» и «неверный пароль»:
    // так нельзя перебором узнать, какие email зарегистрированы
    if (!user || !(await bcrypt.compare(password, user.passwordHash))) {
      throw new UnauthorizedException('Неверный email или пароль');
    }
    return this.issueToken(user);
  }

  /** Вход без пароля для посетителей портфолио. Отключается DEMO_LOGIN_ENABLED=false */
  async demoLogin(role: Role = Role.ADMIN) {
    if (this.config.get('DEMO_LOGIN_ENABLED', 'true') === 'false') {
      throw new ForbiddenException('Демо-вход отключён');
    }
    const user = await this.prisma.user.findUnique({
      where: { email: DEMO_ACCOUNTS[role] },
    });
    if (!user)
      throw new UnauthorizedException(
        'Демо-аккаунт не найден: запустите npm run db:seed',
      );
    return this.issueToken(user);
  }

  async me(userId: number) {
    return this.prisma.user.findUniqueOrThrow({
      where: { id: userId },
      select: { id: true, email: true, name: true, role: true },
    });
  }

  private async issueToken(user: User) {
    const payload: AuthUser = {
      sub: user.id,
      email: user.email,
      name: user.name,
      role: user.role,
    };
    return {
      accessToken: await this.jwt.signAsync(payload),
      user: {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      },
    };
  }
}
