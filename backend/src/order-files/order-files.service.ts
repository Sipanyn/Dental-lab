import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreateOrderFileDto } from './dto/order-file.dto';
import { User } from '@prisma/client';

@Injectable()
export class OrderFilesService {
  constructor(private prisma: PrismaService) {}

  async findByOrder(orderId: string, currentUser: User) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);
    return this.prisma.orderFile.findMany({
      where: { orderId },
      include: { uploadedBy: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  async create(dto: CreateOrderFileDto, currentUser: User) {
    const order = await this.prisma.order.findUnique({ where: { id: dto.orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);
    return this.prisma.orderFile.create({
      data: {
        orderId: dto.orderId,
        uploadedById: currentUser.id,
        fileUrl: dto.fileUrl,
        fileName: dto.fileName,
        fileType: dto.fileType,
        fileSize: dto.fileSize,
        category: dto.category,
      },
      include: { uploadedBy: true },
    });
  }

  async remove(id: string, currentUser: User) {
    const file = await this.prisma.orderFile.findUnique({ where: { id }, include: { order: true } });
    if (!file) {
      throw new NotFoundException('File not found');
    }
    this.ensureOrderAccess(currentUser, file.order);
    await this.prisma.orderFile.delete({ where: { id } });
    return { message: 'File deleted' };
  }

  private ensureOrderAccess(currentUser: User, order: { dentistId: string; technicianId: string | null }) {
    if (currentUser.role === 'ADMIN') return;
    if (currentUser.role === 'DENTIST' && order.dentistId === currentUser.id) return;
    if (currentUser.role === 'TECHNICIAN' && order.technicianId === currentUser.id) return;
    throw new ForbiddenException('You do not have access to this order');
  }
}
