import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';
import { User } from '@prisma/client';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findAll(currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can list users');
    }
    return this.prisma.user.findMany({
      select: {
        id: true, email: true, role: true, fullName: true, phone: true, clinicName: true,
        isActive: true, createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });
  }

  async findOne(id: string, currentUser: User) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    this.ensureAccess(currentUser, user);
    return this.sanitize(user);
  }

  async update(id: string, dto: UpdateUserDto, currentUser: User) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    this.ensureAccess(currentUser, user);

    // Non-admins cannot change roles or deactivate others
    if (currentUser.role !== 'ADMIN') {
      delete dto.role;
      delete dto.isActive;
    }

    const updated = await this.prisma.user.update({
      where: { id },
      data: {
        ...(dto.fullName ? { fullName: dto.fullName } : {}),
        ...(dto.phone !== undefined ? { phone: dto.phone } : {}),
        ...(dto.clinicName !== undefined ? { clinicName: dto.clinicName } : {}),
        ...(dto.role ? { role: dto.role } : {}),
        ...(dto.isActive !== undefined ? { isActive: dto.isActive } : {}),
      },
    });
    return this.sanitize(updated);
  }

  async remove(id: string, currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can delete users');
    }
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    if (user.id === currentUser.id) {
      throw new ForbiddenException('Cannot delete your own account');
    }
    await this.prisma.user.delete({ where: { id } });
    return { message: 'User deleted' };
  }

  private ensureAccess(currentUser: User, target: User) {
    if (currentUser.role === 'ADMIN') return;
    if (currentUser.id === target.id) return;
    throw new ForbiddenException('You can only access your own account');
  }

  private sanitize(user: User) {
    const { passwordHash, refreshToken, ...rest } = user;
    return rest;
  }
}
