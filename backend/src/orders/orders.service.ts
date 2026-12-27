import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import {
  CreateOrderDto,
  UpdateOrderDto,
  ChangeStatusDto,
} from './dto/order.dto';
import {
  OrderStatus,
  Priority,
  ServiceType,
  User,
  Order,
} from '@prisma/client';

type AllowedTransition = { to: OrderStatus; allowedRoles: string[] };

const ALLOWED_TRANSITIONS: Record<OrderStatus, AllowedTransition[]> = {
  PENDING_ASSIGNMENT: [
    { to: 'ASSIGNED', allowedRoles: ['ADMIN'] },
    { to: 'CANCELLED', allowedRoles: ['ADMIN', 'DENTIST'] },
  ],
  ASSIGNED: [
    { to: 'IN_PROGRESS', allowedRoles: ['TECHNICIAN'] },
    { to: 'CANCELLED', allowedRoles: ['ADMIN'] },
  ],
  IN_PROGRESS: [
    { to: 'TRY_IN', allowedRoles: ['TECHNICIAN'] },
    { to: 'CANCELLED', allowedRoles: ['ADMIN'] },
  ],
  TRY_IN: [
    { to: 'APPROVED', allowedRoles: ['DENTIST', 'ADMIN'] },
    { to: 'NEEDS_REVISION', allowedRoles: ['DENTIST', 'ADMIN'] },
    { to: 'CANCELLED', allowedRoles: ['ADMIN'] },
  ],
  APPROVED: [
    { to: 'DELIVERED', allowedRoles: ['ADMIN'] },
    { to: 'CANCELLED', allowedRoles: ['ADMIN'] },
  ],
  NEEDS_REVISION: [
    { to: 'IN_PROGRESS', allowedRoles: ['TECHNICIAN'] },
    { to: 'CANCELLED', allowedRoles: ['ADMIN'] },
  ],
  DELIVERED: [],
  CANCELLED: [],
};

@Injectable()
export class OrdersService {
  constructor(private prisma: PrismaService) {}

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
        messages: { include: { sender: true, receiver: true }, orderBy: { createdAt: 'asc' } },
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
        messages: { include: { sender: true, receiver: true }, orderBy: { createdAt: 'asc' } },
      },
    });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);
    return order;
  }

  async create(dto: CreateOrderDto, currentUser: User) {
    if (currentUser.role !== 'DENTIST' && currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only dentists and admins can create orders');
    }

    let technicianId: string | undefined = dto.technicianId;
    if (technicianId) {
      const tech = await this.prisma.user.findUnique({ where: { id: technicianId } });
      if (!tech || tech.role !== 'TECHNICIAN') {
        throw new BadRequestException('Technician not found');
      }
    }

    // Generate order code
    const count = await this.prisma.order.count();
    const orderCode = `ORD-${new Date().getFullYear()}-${String(count + 1).padStart(4, '0')}`;

    return this.prisma.order.create({
      data: {
        orderCode,
        dentistId: currentUser.id,
        technicianId: technicianId ?? null,
        serviceType: (dto.serviceType ?? 'CROWN_BRIDGE') as any,
        status: 'PENDING_ASSIGNMENT',
        priority: (dto.priority ?? 'NORMAL') as any,
        description: dto.description ?? null,
        dueDate: dto.dueDate ?? null,
      },
      include: { dentist: true, technician: true, files: true },
    });
  }

  async update(id: string, dto: UpdateOrderDto, currentUser: User) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);

    if (order.status === 'DELIVERED' || order.status === 'CANCELLED') {
      throw new BadRequestException('Cannot modify a delivered or cancelled order');
    }

    if (dto.technicianId) {
      const tech = await this.prisma.user.findUnique({ where: { id: dto.technicianId } });
      if (!tech || tech.role !== 'TECHNICIAN') {
        throw new BadRequestException('Technician not found');
      }
    }

    return this.prisma.order.update({
      where: { id },
      data: {
        ...(dto.description !== undefined ? { description: dto.description } : {}),
        ...(dto.priority ? { priority: dto.priority } : {}),
        ...(dto.dueDate !== undefined ? { dueDate: dto.dueDate } : {}),
        ...(dto.technicianId !== undefined ? { technicianId: dto.technicianId } : {}),
        ...(dto.serviceType ? { serviceType: dto.serviceType } : {}),
      },
      include: { dentist: true, technician: true, files: true },
    });
  }

  async changeStatus(id: string, dto: ChangeStatusDto, currentUser: User) {
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    this.ensureOrderAccess(currentUser, order);

    if (order.status === dto.status) {
      throw new BadRequestException(`Order is already ${dto.status}`);
    }

    const allowed = ALLOWED_TRANSITIONS[order.status]?.find((t) => t.to === dto.status);
    if (!allowed) {
      throw new BadRequestException(`Transition from ${order.status} to ${dto.status} is not allowed`);
    }

    if (!allowed.allowedRoles.includes(currentUser.role)) {
      throw new ForbiddenException(`${currentUser.role} cannot transition order to ${dto.status}`);
    }

    // Ownership / assignment enforcement per transition
    if (dto.status === 'ASSIGNED' && currentUser.role === 'ADMIN') {
      // Admin assigns - must set technicianId on the order via update
      // The order already has technicianId set by the update path or this transition
      if (!order.technicianId) {
        throw new BadRequestException('Cannot assign order without a technician');
      }
    }

    if (
      dto.status === 'IN_PROGRESS' &&
      order.status === 'ASSIGNED' &&
      currentUser.role === 'TECHNICIAN' &&
      order.technicianId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only start work on orders assigned to you');
    }

    if (
      dto.status === 'TRY_IN' &&
      currentUser.role === 'TECHNICIAN' &&
      order.technicianId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only move your assigned orders to try-in');
    }

    if (
      (dto.status === 'APPROVED' || dto.status === 'NEEDS_REVISION') &&
      currentUser.role === 'DENTIST' &&
      order.dentistId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only approve or request revision on your own orders');
    }

    const updated = await this.prisma.$transaction(async (tx) => {
      const orderUpdated = await tx.order.update({
        where: { id },
        data: { status: dto.status },
      });

      await tx.orderStatusLog.create({
        data: {
          orderId: id,
          fromStatus: order.status,
          toStatus: dto.status,
          changedById: currentUser.id,
          note: dto.note ?? null,
        },
      });

      return orderUpdated;
    });

    return this.prisma.order.findUnique({
      where: { id },
      include: {
        dentist: true,
        technician: true,
        files: true,
        statusLogs: { include: { changedByUser: true }, orderBy: { createdAt: 'desc' } },
        messages: { include: { sender: true, receiver: true }, orderBy: { createdAt: 'asc' } },
      },
    });
  }

  async remove(id: string, currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can delete orders');
    }
    const order = await this.prisma.order.findUnique({ where: { id } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }
    await this.prisma.order.delete({ where: { id } });
    return { message: 'Order deleted' };
  }

  private ensureOrderAccess(currentUser: User, order: Order) {
    if (currentUser.role === 'ADMIN') return;
    if (currentUser.role === 'DENTIST' && order.dentistId === currentUser.id) return;
    if (currentUser.role === 'TECHNICIAN' && order.technicianId === currentUser.id) return;
    throw new ForbiddenException('You do not have access to this order');
  }
}
