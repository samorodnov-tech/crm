import { PartialType } from '@nestjs/swagger';
import { CreateClientDto } from './create-client.dto.js';

/** При обновлении все поля необязательные: присылаем только то, что меняем */
export class UpdateClientDto extends PartialType(CreateClientDto) {}
