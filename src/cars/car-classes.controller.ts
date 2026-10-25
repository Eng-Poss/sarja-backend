import { Controller, Get } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { CarClass } from '@prisma/client';

@ApiTags('Cars')
@Controller('cars/classes')
export class CarClassesController {
  @Get()
  getAll() {
    return { data: Object.values(CarClass) };
  }
}