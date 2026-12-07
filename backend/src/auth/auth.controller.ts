import { Body, Controller, Get, HttpCode, Post } from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiOkResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { AuthService } from './auth.service.js';
import type { AuthUser } from './auth.types.js';
import { CurrentUser, Public } from './decorators.js';
import { DemoLoginDto } from './dto/demo-login.dto.js';
import { LoginDto } from './dto/login.dto.js';

@ApiTags('Вход')
@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Public()
  @Post('login')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Токен и данные пользователя' })
  @ApiUnauthorizedResponse({ description: 'Неверный email или пароль' })
  login(@Body() dto: LoginDto) {
    return this.authService.login(dto);
  }

  @Public()
  @Post('demo')
  @HttpCode(200)
  @ApiOkResponse({ description: 'Вход в демо-аккаунт без пароля' })
  demo(@Body() dto: DemoLoginDto) {
    return this.authService.demoLogin(dto.role);
  }

  @Get('me')
  @ApiBearerAuth()
  me(@CurrentUser() user: AuthUser) {
    return this.authService.me(user.sub);
  }
}
