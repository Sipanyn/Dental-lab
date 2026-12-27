import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { PrismaModule } from './common/prisma/prisma.module';
import { AuthModule } from './auth/auth.module';
import { UsersModule } from './users/users.module';
import { OrderModule } from './order/order.module';
import { OrderFilesModule } from './order-files/order-files.module';
import { PortfolioModule } from './portfolio/portfolio.module';
import { MessagesModule } from './messages/messages.module';

@Module({
  imports: [
    ConfigModule.forRoot({ isGlobal: true, envFilePath: '.env' }),
    PrismaModule,
    AuthModule,
    UsersModule,
    OrderModule,
    OrderFilesModule,
    PortfolioModule,
    MessagesModule,
  ],
})
export class AppModule {}
