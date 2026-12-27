import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { OrderStatusService } from './order-status.service';
import { CreateOrderDto } from './dto/create-order.dto';
import { AssignOrderDto } from './dto/assign-order.dto';
import { OrderStatus, Priority, ServiceType, User, Order } from '@prisma/client';
interface MulterFile {
  originalname: string;
  mimetype: string;
  size: number;
}

@Injectable()
export class OrderService {
  constructor(
    private prisma: PrismaService,
    private orderStatusService: OrderStatusService,
  ) {}

  async create(dto: CreateOrderDto, currentUser: User) {
    if (currentUser.role !== 'DENTIST' && currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only dentists and admins can create orders');
    }

    const count = await this.prisma.order.count();
    const orderCode = `ORD-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    return this.prisma.order.create({
      data: {
        orderCode,
        dentistId: currentUser.id,
        status: 'PENDING_ASSIGNMENT',
        priority: (dto.priority ?? 'NORMAL') as any,
        serviceType: (dto.serviceType ?? 'CROWN_BRIDGE') as any,
        description: dto.description ?? null,
        dueDate: dto.dueDate ?? null,
      },
      include: {
        dentist: true,
        technician: true,
        files: true,
        statusLogs: { include: { changedByUser: true }, orderBy: { createdAt: 'desc' } },
      },
    });
  }

  async findAll(currentUser: User) {
    let where: any = {};
    if (currentUser.role === 'DENTIST') {
      where = { dentistId: currentUser.id };
    } else if (currentUser.role === 'TECHNICIAN') {
      where = { technicianId: currentUser.id };
    }
    return this.prisma.order.findMany({
      where,
      include: {
        dentist: true,
        technician: true,
        files: true,
        statusLogs: { include: { changedByUser: true }, orderBy: { createdAt: 'desc' } },
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, currentUser: User) {
    const order = await this.prisma.order.findUnique({
      where: { id },
      include: {
        dentist: true,
        technician: true,
        files: true,
        statusLogs: { include: { changedByUser: true }, orderBy: { createdAt: 'desc' } },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);
    return order;
  }

  async assign(id: string, dto: AssignOrderDto, currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can assign orders');
    }

    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status !== 'PENDING_ASSIGNMENT') {
      throw new BadRequestException('Only PENDING_ASSIGNMENT orders can be assigned');
    }

    const tech = await this.prisma.user.findUnique({ where: { id: dto.technicianId } });
    if (!tech || tech.role !== 'TECHNICIAN') {
      throw new BadRequestException('Technician not found');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id },
        data: { technicianId: dto.technicianId, status: 'ASSIGNED' },
      });

      await tx.orderStatusLog.create({
        data: {
          orderId: id,
          fromStatus: 'PENDING_ASSIGNMENT',
          toStatus: 'ASSIGNED',
          changedById: currentUser.id,
          note: `Assigned to ${tech.fullName}`,
        },
      });

      return updated;
    });
  }

  async uploadFile(orderId: string, file: MulterFile, currentUser: User) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);

    return this.prisma.orderFile.create({
      data: {
        orderId,
        uploadedById: currentUser.id,
        fileUrl: `placeholder://${file.originalname}`,
        fileName: file.originalname,
        fileType: file.mimetype,
        fileSize: file.size,
        category: 'PHOTO',
      },
      include: { uploadedBy: true },
    });
  }

  async listFiles(orderId: string, currentUser: User) {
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

  private ensureOrderAccess(currentUser: User, order: Order) {
    if (currentUser.role === 'ADMIN') return;
    if (currentUser.role === 'DENTIST' && order.dentistId === currentUser.id) return;
    if (currentUser.role === 'TECHNICIAN' && order.technicianId === currentUser.id) return;
    throw new ForbiddenException('You do not have access to this order');
  }
}
