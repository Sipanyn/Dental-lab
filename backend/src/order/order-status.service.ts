import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { OrderStatus, User } from '@prisma/client';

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
export class OrderStatusService {
  constructor(private prisma: PrismaService) {}

  async transition(
    orderId: string,
    toStatus: OrderStatus,
    currentUser: User,
    note?: string,
  ) {
    const order = await this.prisma.order.findUnique({ where: { id: orderId } });
    if (!order) {
      throw new NotFoundException('Order not found');
    }

    if (order.status === toStatus) {
      throw new BadRequestException(`Order is already ${toStatus}`);
    }

    const allowed = ALLOWED_TRANSITIONS[order.status]?.find((t) => t.to === toStatus);
    if (!allowed) {
      throw new BadRequestException(`Transition from ${order.status} to ${toStatus} is not allowed`);
    }

    if (!allowed.allowedRoles.includes(currentUser.role)) {
      throw new ForbiddenException(`${currentUser.role} cannot transition order to ${toStatus}`);
    }

    if (
      (toStatus === 'IN_PROGRESS' || toStatus === 'TRY_IN') &&
      currentUser.role === 'TECHNICIAN' &&
      order.technicianId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only transition orders assigned to you');
    }

    if (
      (toStatus === 'APPROVED' || toStatus === 'NEEDS_REVISION') &&
      currentUser.role === 'DENTIST' &&
      order.dentistId !== currentUser.id
    ) {
      throw new ForbiddenException('You can only transition your own orders');
    }

    return this.prisma.$transaction(async (tx) => {
      const updated = await tx.order.update({
        where: { id: orderId },
        data: { status: toStatus },
      });

      await tx.orderStatusLog.create({
        data: {
          orderId,
          fromStatus: order.status,
          toStatus,
          changedById: currentUser.id,
          note: note ?? null,
        },
      });

      return updated;
    });
  }
}
