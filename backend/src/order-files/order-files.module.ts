import { Module } from '@nestjs/common';
import { OrderFilesController } from './order-files.controller';
import { OrderFilesService } from './order-files.service';

@Module({
  controllers: [OrderFilesController],
  providers: [OrderFilesService],
})
export class OrderFilesModule {}
