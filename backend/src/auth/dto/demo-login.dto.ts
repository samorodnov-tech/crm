import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsEnum, IsOptional } from 'class-validator';
import { Role } from '../../generated/prisma/enums.js';

export class DemoLoginDto {
  @ApiPropertyOptional({
    enum: Role,
    default: Role.ADMIN,
    description: 'Под какой ролью войти',
  })
  @IsOptional()
  @IsEnum(Role)
  role?: Role;
}
