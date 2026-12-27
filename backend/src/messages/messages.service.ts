import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateMessageDto } from './dto/message.dto';
import { User } from '@prisma/client';

@Injectable()
export class MessagesService {
  constructor(private prisma: PrismaService) {}

  async findByOrder(orderId: string, currentUser: User) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);
    return this.prisma.message.findMany({
      where: { orderId },
      include: { sender: true, receiver: true },
      orderBy: { createdAt: 'asc' },
    });
  }

  async findForUser(currentUser: User) {
    return this.prisma.message.findMany({
      where: { receiverId: currentUser.id },
      include: { sender: true, order: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateMessageDto, currentUser: User) {
    if (dto.orderId) {
      const order = await this.prisma.order.findUnique({ where: { id: dto.orderId } });
      if (!order) {
        throw new NotFoundException('Order not found');
      }
      this.ensureOrderAccess(currentUser, order);
    }

    const receiver = await this.prisma.user.findUnique({ where: { id: dto.receiverId } });
    if (!receiver) {
      throw new NotFoundException('Receiver not found');
    }

    return this.prisma.message.create({
      data: {
        orderId: dto.orderId ?? null,
        senderId: currentUser.id,
        receiverId: dto.receiverId,
        body: dto.body,
      },
      include: { sender: true, receiver: true, order: true },
    });
  }

  async markRead(id: string, currentUser: User) {
    const message = await this.prisma.message.findUnique({ where: { id } });
    if (!message) {
      throw new NotFoundException('Message not found');
    }
    if (message.receiverId !== currentUser.id && currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('You can only mark your own messages as read');
    }
    return this.prisma.message.update({ where: { id }, data: { isRead: true } });
  }

  private ensureOrderAccess(currentUser: User, order: { dentistId: string; technicianId: string | null }) {
    if (currentUser.role === 'ADMIN') return;
    if (currentUser.role === 'DENTIST' && order.dentistId === currentUser.id) return;
    if (currentUser.role === 'TECHNICIAN' && order.technicianId === currentUser.id) return;
    throw new ForbiddenException('You do not have access to this order');
  }
}
