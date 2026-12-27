import {
  IsString,
  IsOptional,
  IsEnum,
  IsDateString,
  MinLength,
  MaxLength,
} from 'class-validator';
import { OrderStatus, Priority, ServiceType } from '@prisma/client';

export class CreateOrderDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  description?: string;

  @IsOptional()
  @IsEnum(['FULL_DENTURE', 'PARTIAL_DENTURE', 'CROWN_BRIDGE', 'IMPLANT', 'ORTHODONTICS', 'CAD_CAM'])
  serviceType?: ServiceType;

  @IsOptional()
  @IsEnum(['LOW', 'NORMAL', 'HIGH'])
  priority?: Priority;

  @IsOptional()
  @IsDateString()
  dueDate?: string;
}
