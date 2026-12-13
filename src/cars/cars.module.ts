import { Module } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CarBrandsService } from './car-brands.service';
import { CarModelsService } from './car-models.service';
import { CarBrandsController } from './car-brands.controller';
import { CarModelsController } from './car-models.controller';
import { CarClassesController } from './car-classes.controller';

@Module({
  controllers: [CarBrandsController, CarModelsController, CarClassesController],
  providers: [CarBrandsService, CarModelsService, PrismaService],
})
export class CarsModule {}
