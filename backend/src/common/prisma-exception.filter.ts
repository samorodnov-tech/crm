import { ArgumentsHost, Catch, HttpStatus } from '@nestjs/common';
import { BaseExceptionFilter } from '@nestjs/core';
import type { Response } from 'express';
import { Prisma } from '../generated/prisma/client.js';

/**
 * Переводит ошибки базы в понятные HTTP-ответы.
 * Без фильтра любая из них превращалась бы в 500 «Internal server error».
 */
const PRISMA_TO_HTTP: Record<
  string,
  { status: HttpStatus; error: string; message: string }
> = {
  P2025: {
    status: HttpStatus.NOT_FOUND,
    error: 'Not Found',
    message: 'Запись не найдена',
  },
  P2003: {
    status: HttpStatus.BAD_REQUEST,
    error: 'Bad Request',
    message: 'Связанная запись не найдена (проверь clientId / managerId)',
  },
  P2002: {
    status: HttpStatus.CONFLICT,
    error: 'Conflict',
    message: 'Такая запись уже существует',
  },
};

@Catch(Prisma.PrismaClientKnownRequestError)
export class PrismaExceptionFilter extends BaseExceptionFilter {
  catch(exception: Prisma.PrismaClientKnownRequestError, host: ArgumentsHost) {
    const mapped = PRISMA_TO_HTTP[exception.code];
    // Незнакомую ошибку отдаём стандартному обработчику Nest (будет 500)
    if (!mapped) return super.catch(exception, host);

    host
      .switchToHttp()
      .getResponse<Response>()
      .status(mapped.status)
      .json({
        statusCode: mapped.status,
        message: mapped.message,
        error: mapped.error,
      });
  }
}
