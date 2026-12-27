import { IsEnum, IsOptional, IsString } from 'class-validator';
import { OrderStatus } from '@prisma/client';

export class ChangeStatusDto {
  @IsEnum(['PENDING_ASSIGNMENT', 'ASSIGNED', 'IN_PROGRESS', 'TRY_IN', 'APPROVED', 'NEEDS_REVISION', 'DELIVERED', 'CANCELLED'])
  status!: OrderStatus;

  @IsOptional()
  @IsString()
  note?: string;
}
