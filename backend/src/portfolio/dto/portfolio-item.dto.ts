import { IsString, IsOptional, IsEnum, MaxLength, MinLength } from 'class-validator';
import { ServiceType } from '@prisma/client';

export class CreatePortfolioItemDto {
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title!: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsString()
  @MaxLength(500)
  imageUrl!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  beforeImageUrl?: string;

  @IsEnum(['FULL_DENTURE', 'PARTIAL_DENTURE', 'CROWN_BRIDGE', 'IMPLANT', 'ORTHODONTICS', 'CAD_CAM'])
  category!: ServiceType;

  @IsOptional()
  isPublished?: boolean;
}

export class UpdatePortfolioItemDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  title?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  imageUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  beforeImageUrl?: string;

  @IsOptional()
  @IsEnum(['FULL_DENTURE', 'PARTIAL_DENTURE', 'CROWN_BRIDGE', 'IMPLANT', 'ORTHODONTICS', 'CAD_CAM'])
  category?: ServiceType;

  @IsOptional()
  isPublished?: boolean;
}
