import { ApiProperty } from '@nestjs/swagger';
import { IsEmail, IsString, MinLength } from 'class-validator';

export class LoginDto {
  @ApiProperty({ example: 'admin@demo.crm' })
  @IsEmail()
  email: string;

  @ApiProperty({ example: 'demo12345' })
  @IsString()
  @MinLength(8)
  password: string;
}
