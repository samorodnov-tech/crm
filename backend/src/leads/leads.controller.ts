import { Body, Controller, Post, UseGuards } from '@nestjs/common';
import {
  ApiCreatedResponse,
  ApiOperation,
  ApiSecurity,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import { Public } from '../auth/decorators.js';
import { CreateLeadDto } from './dto/create-lead.dto.js';
import { LeadsKeyGuard } from './leads-key.guard.js';
import { LeadsService } from './leads.service.js';

@ApiTags('leads')
@ApiSecurity('leads-key')
@Controller('leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  // JWT здесь не нужен: бот входит по своему ключу, а не как сотрудник
  @Public()
  @UseGuards(LeadsKeyGuard)
  @Post()
  @ApiOperation({ summary: 'Принять заявку из Telegram-бота' })
  @ApiCreatedResponse({ description: '{ clientId, orderId, newClient }' })
  @ApiUnauthorizedResponse({ description: 'Нет ключа или он неверный' })
  create(@Body() dto: CreateLeadDto) {
    return this.leads.create(dto);
  }
}
