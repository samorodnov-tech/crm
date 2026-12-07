import {
  Controller,
  DefaultValuePipe,
  Get,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { ApiBearerAuth, ApiQuery, ApiTags } from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser } from '../auth/decorators.js';
import { StatsService } from './stats.service.js';

@ApiTags('Статистика')
@ApiBearerAuth()
@Controller('stats')
export class StatsController {
  constructor(private readonly statsService: StatsService) {}

  @Get('dashboard')
  @ApiQuery({
    name: 'months',
    required: false,
    description: 'За сколько месяцев график (1–24)',
    example: 6,
  })
  dashboard(
    @CurrentUser() user: AuthUser,
    @Query('months', new DefaultValuePipe(6), ParseIntPipe) months: number,
  ) {
    return this.statsService.dashboard(user, Math.min(Math.max(months, 1), 24));
  }
}
