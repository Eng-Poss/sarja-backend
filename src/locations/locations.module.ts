import { Module } from '@nestjs/common';
import { LocationsService } from './locations.service';
import { GovernoratesController } from './governorates.controller';
import { DistrictsController } from './districts.controller';
import { VillagesController } from './villages.controller';
import { PrismaModule } from 'src/prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [
    GovernoratesController,
    DistrictsController,
    VillagesController,
  ],
  providers: [LocationsService],
  exports: [LocationsService],
})
export class LocationsModule {}
