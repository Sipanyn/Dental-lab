import {
  Controller, Get, Post, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { OrderFilesService } from './order-files.service';
import { CreateOrderFileDto } from './dto/order-file.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { User } from '@prisma/client';

@ApiTags('order-files')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('order-files')
export class OrderFilesController {
  constructor(private orderFilesService: OrderFilesService) {}

  @Get('order/:orderId')
  findByOrder(@Param('orderId') orderId: string, @CurrentUser() user: User) {
    return this.orderFilesService.findByOrder(orderId, user);
  }

  @Post()
  create(@Body() dto: CreateOrderFileDto, @CurrentUser() user: User) {
    return this.orderFilesService.create(dto, user);
  }

  @Delete(':id')
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.orderFilesService.remove(id, user);
  }
}
