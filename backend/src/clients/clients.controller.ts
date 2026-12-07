import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiForbiddenResponse,
  ApiNoContentResponse,
  ApiNotFoundResponse,
  ApiTags,
  ApiUnauthorizedResponse,
} from '@nestjs/swagger';
import type { AuthUser } from '../auth/auth.types.js';
import { CurrentUser, Roles } from '../auth/decorators.js';
import { ListClientsDto } from './dto/list-clients.dto.js';
import { Role } from '../generated/prisma/enums.js';
import { ClientsService } from './clients.service.js';
import { CreateClientDto } from './dto/create-client.dto.js';
import { UpdateClientDto } from './dto/update-client.dto.js';

/** Контроллер только принимает HTTP-запрос и отдаёт ответ. Вся логика — в сервисе */
@ApiTags('Клиенты')
@ApiBearerAuth()
@ApiUnauthorizedResponse({ description: 'Нет токена или он истёк' })
@Controller('clients')
export class ClientsController {
  constructor(private readonly clientsService: ClientsService) {}

  @Post()
  create(@Body() dto: CreateClientDto, @CurrentUser() user: AuthUser) {
    return this.clientsService.create(dto, user);
  }

  @Get()
  findAll(@Query() query: ListClientsDto, @CurrentUser() user: AuthUser) {
    return this.clientsService.findAll(query, user);
  }

  // ParseIntPipe: /clients/abc → 400, а не ошибка где-то в базе
  @Get(':id')
  @ApiNotFoundResponse({
    description: 'Клиент не найден или принадлежит другому менеджеру',
  })
  findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() user: AuthUser,
  ) {
    return this.clientsService.findOne(id, user);
  }

  @Patch(':id')
  @ApiNotFoundResponse({
    description: 'Клиент не найден или принадлежит другому менеджеру',
  })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateClientDto,
    @CurrentUser() user: AuthUser,
  ) {
    return this.clientsService.update(id, dto, user);
  }

  @Delete(':id')
  @Roles(Role.ADMIN)
  @HttpCode(204)
  @ApiNoContentResponse({ description: 'Клиент и его заказы удалены' })
  @ApiForbiddenResponse({ description: 'Удалять может только админ' })
  @ApiNotFoundResponse({ description: 'Клиент не найден' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.clientsService.remove(id);
  }
}
