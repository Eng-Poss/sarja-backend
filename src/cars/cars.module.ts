import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CarBrandsService } from './car-brands.service';
import { CarModelsService } from './car-models.service';
import { CarBrandsController } from './car-brands.controller';
import { CarModelsController } from './car-models.controller';

@Module({
  controllers: [CarBrandsController, CarModelsController],
  providers: [CarBrandsService, CarModelsService, PrismaService],
})
export class CarsModule {}