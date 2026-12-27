import {
  Controller,
  Post,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
  UploadedFile,
  UseInterceptors,
  BadRequestException,
} from '@nestjs/common';
import { OrderService } from './order.service';
import { OrderStatusService } from './order-status.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { ChangeStatusDto } from './dto/change-status.dto';
import { AssignOrderDto } from './dto/assign-order.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { FileInterceptor } from '@nestjs/platform-express';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { User, OrderStatus } from '@prisma/client';
interface MulterFile {
  originalname: string;
  mimetype: string;
  size: number;
}

@ApiTags('orders')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('orders')
export class OrderController {
  constructor(
    private orderService: OrderService,
    private orderStatusService: OrderStatusService,
  ) {}

  @Post()
  create(@Body() dto: CreateOrderDto, @CurrentUser() user: User) {
    return this.orderService.create(dto, user);
  }

  @Get()
  findAll(@CurrentUser() user: User) {
    return this.orderService.findAll(user);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() user: User) {
    return this.orderService.findOne(id, user);
  }

  @Patch(':id/status')
  async changeStatus(
    @Param('id') id: string,
    @Body() dto: ChangeStatusDto,
    @CurrentUser() user: User,
  ) {
    return this.orderStatusService.transition(id, dto.status, user, dto.note);
  }

  @Patch(':id/assign')
  @Roles('ADMIN')
  async assign(
    @Param('id') id: string,
    @Body() dto: AssignOrderDto,
    @CurrentUser() user: User,
  ) {
    return this.orderService.assign(id, dto, user);
  }

  @Post(':id/files')
  @UseInterceptors(FileInterceptor('file'))
  async uploadFile(
    @Param('id') id: string,
    @UploadedFile() file: MulterFile,
    @CurrentUser() user: User,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }
    return this.orderService.uploadFile(id, file, user);
  }

  @Get(':id/files')
  listFiles(@Param('id') id: string, @CurrentUser() user: User) {
    return this.orderService.listFiles(id, user);
  }
}
