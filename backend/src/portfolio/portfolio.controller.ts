import {
  Controller, Get, Post, Patch, Delete, Param, Body, UseGuards,
} from '@nestjs/common';
import { PortfolioService } from './portfolio.service';
import { CreatePortfolioItemDto, UpdatePortfolioItemDto } from './dto/portfolio-item.dto';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { Roles } from '../common/decorators/roles.decorator';
import { ApiTags, ApiBearerAuth } from '@nestjs/swagger';
import { User } from '@prisma/client';

@ApiTags('portfolio')
@Controller('portfolio')
export class PortfolioController {
  constructor(private portfolioService: PortfolioService) {}

  @Get()
  findPublished() {
    return this.portfolioService.findPublished();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Get('admin')
  @Roles('ADMIN')
  findAllAdmin(@CurrentUser() user: User) {
    return this.portfolioService.findAllAdmin();
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Post('admin')
  @Roles('ADMIN')
  create(@Body() dto: CreatePortfolioItemDto, @CurrentUser() user: User) {
    return this.portfolioService.create(dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Patch('admin/:id')
  @Roles('ADMIN')
  async update(@Param('id') id: string, @Body() dto: UpdatePortfolioItemDto, @CurrentUser() user: User) {
    return this.portfolioService.update(id, dto, user);
  }

  @UseGuards(JwtAuthGuard, RolesGuard)
  @ApiBearerAuth()
  @Delete('admin/:id')
  @Roles('ADMIN')
  async remove(@Param('id') id: string, @CurrentUser() user: User) {
    return this.portfolioService.remove(id, user);
  }
}
