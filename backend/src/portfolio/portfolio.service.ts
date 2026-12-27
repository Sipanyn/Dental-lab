import { Injectable, NotFoundException, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../common/prisma/prisma.service';
import { CreatePortfolioItemDto, UpdatePortfolioItemDto } from './dto/portfolio-item.dto';
import { User } from '@prisma/client';

@Injectable()
export class PortfolioService {
  constructor(private prisma: PrismaService) {}

  findPublished() {
    return this.prisma.portfolioItem.findMany({
      where: { isPublished: true },
      include: { createdBy: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  findAllAdmin() {
    return this.prisma.portfolioItem.findMany({
      include: { createdBy: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  create(dto: CreatePortfolioItemDto, currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can manage portfolio');
    }
    return this.prisma.portfolioItem.create({
      data: {
        ...dto,
        createdById: currentUser.id,
      },
      include: { createdBy: true },
    });
  }

  update(id: string, dto: UpdatePortfolioItemDto, currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can manage portfolio');
    }
    return this.prisma.portfolioItem.findUnique({ where: { id } }).then((p) => {
      if (!p) throw new NotFoundException('Portfolio item not found');
      return this.prisma.portfolioItem.update({ where: { id }, data: dto, include: { createdBy: true } });
    });
  }

  remove(id: string, currentUser: User) {
    if (currentUser.role !== 'ADMIN') {
      throw new ForbiddenException('Only admins can manage portfolio');
    }
    return this.prisma.portfolioItem.findUnique({ where: { id } }).then((p) => {
      if (!p) throw new NotFoundException('Portfolio item not found');
      return this.prisma.portfolioItem.delete({ where: { id } });
    });
  }
}
