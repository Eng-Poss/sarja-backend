import { Controller, Get } from '@nestjs/common';
import { ApiResponse, ApiTags } from '@nestjs/swagger';
import { CarClass } from '@prisma/client';

@ApiTags('Cars')
@Controller('cars/classes')
export class CarClassesController {
  @Get()
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      example: {
        data: [
          'sedan',
          'suv',
          'hatchback',
          'coupe',
          'pickup',
          'van',
          'convertible',
        ],
      },
    },
  })
  getAll() {
    return { data: Object.values(CarClass) };
  }
}
