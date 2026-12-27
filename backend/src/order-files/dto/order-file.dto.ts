import { IsString, IsOptional, IsEnum, IsInt, Min, MaxLength } from 'class-validator';
import { FileCategory } from '@prisma/client';

export class CreateOrderFileDto {
  @IsString()
  orderId!: string;

  @IsString()
  @MaxLength(500)
  fileUrl!: string;

  @IsString()
  @MaxLength(255)
  fileName!: string;

  @IsString()
  @MaxLength(100)
  fileType!: string;

  @IsInt()
  @Min(0)
  fileSize!: number;

  @IsEnum(['IMPRESSION', 'SCAN', 'PHOTO', 'PROGRESS', 'FINAL'])
  category!: FileCategory;
}
