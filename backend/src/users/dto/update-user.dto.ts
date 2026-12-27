import { IsString, IsOptional, IsEnum, MaxLength, MinLength } from 'class-validator';

export class UpdateUserDto {
  @IsOptional()
  @IsString()
  @MinLength(1)
  @MaxLength(200)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  clinicName?: string;

  @IsOptional()
  @IsEnum(['ADMIN', 'DENTIST', 'TECHNICIAN'])
  role?: 'ADMIN' | 'DENTIST' | 'TECHNICIAN';

  @IsOptional()
  isActive?: boolean;
}
