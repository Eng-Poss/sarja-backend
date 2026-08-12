import { Module } from '@nestjs/common';
import { OwnershipStatusController } from './ownership-status.controller';
import { OwnershipStatusService } from './ownership-status.service';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [OwnershipStatusController],
  providers: [OwnershipStatusService],
})
export class OwnershipStatusModule {}
