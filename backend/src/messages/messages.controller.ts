import {
  Controller, Get, Post, Patch, Param, Body, UseGuards,
} from '@nestjs/common';
import { MessagesService } from './messages.service';
import { CreateMessageDto } from './dto/message.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { User } from '@prisma/client';

@ApiTags('messages')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('messages')
export class MessagesController {
  constructor(private messagesService: MessagesService) {}

  @Get('order/:orderId')
  findByOrder(@Param('orderId') orderId: string, @CurrentUser() user: User) {
    return this.messagesService.findByOrder(orderId, user);
  }

  @Get('me')
  findForUser(@CurrentUser() user: User) {
    return this.messagesService.findForUser(user);
  }

  @Post()
  create(@Body() dto: CreateMessageDto, @CurrentUser() user: User) {
    return this.messagesService.create(dto, user);
  }

  @Patch(':id/read')
  async markRead(@Param('id') id: string, @CurrentUser() user: User) {
    return this.messagesService.markRead(id, user);
  }
}
