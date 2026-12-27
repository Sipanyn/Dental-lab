import { IsString, IsOptional, MinLength, MaxLength } from 'class-validator';

export class CreateMessageDto {
  @IsOptional()
  @IsString()
  orderId?: string;

  @IsString()
  receiverId!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(2000)
  body!: string;
}
