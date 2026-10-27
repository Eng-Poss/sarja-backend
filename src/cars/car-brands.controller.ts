import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiBody, ApiOperation, ApiParam, ApiResponse, ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/ roles.guard';
import { CarBrandsService } from './car-brands.service';
import { CreateCarBrandDto } from './create-car-brand.dto';
import { UpdateCarBrandDto } from './update-car-brand.dto';

@ApiTags('Cars')
@Controller('cars/brands')
export class CarBrandsController {
  constructor(private readonly service: CarBrandsService) {}

  @Get()
  @ApiResponse({
    status: 200,
    schema: {
      type: 'array',
      example: [
        {
          id: 'uuid-brand-1',
          name: 'Toyota',
          createdAt: '2026-10-25T10:00:00.000Z',
          updatedAt: '2026-10-25T10:00:00.000Z',
          models: [
            { id: 'uuid-model-1', brandId: 'uuid-brand-1', name: 'Corolla' },
            { id: 'uuid-model-2', brandId: 'uuid-brand-1', name: 'Camry' }
          ]
        }
      ]
    }
  })
  findAll() { 
    return this.service.findAll(); 
  }

  @Post() 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { name: { type: 'string', example: 'Toyota' } },
      required: ['name'],
      example: { name: 'Toyota' },
    },
  })
  @ApiResponse({
    status: 201,
    schema: {
      type: 'object',
      example: { id: 'uuid-new', name: 'Toyota', createdAt: '2026-10-25T10:00:00.000Z', updatedAt: '2026-10-25T10:00:00.000Z' }
    }
  })
  @ApiResponse({
    status: 409,
    schema: {
      type: 'object',
      example: { statusCode: 409, message: 'Brand already exists', error: 'Conflict' }
    }
  })
  create(@Body() dto: CreateCarBrandDto) { 
    return this.service.create(dto); 
  }

  @Patch(':id') 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  @ApiBody({
    schema: {
      type: 'object',
      properties: { name: { type: 'string', example: 'Toyota (Updated)' } },
      required: ['name'],
      example: { name: 'Toyota (Updated)' },
    },
  })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      example: { id: 'uuid-brand-1', name: 'Toyota (Updated)', createdAt: '2026-10-25T10:00:00.000Z', updatedAt: '2026-10-25T11:00:00.000Z' }
    }
  })
  @ApiResponse({ 
    status: 404, 
    schema: { type: 'object', example: { statusCode: 404, message: 'Brand not found', error: 'Not Found' } } 
  })
  @ApiResponse({ 
    status: 409, 
    schema: { type: 'object', example: { statusCode: 409, message: 'Brand name already in use', error: 'Conflict' } } 
  })
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCarBrandDto) { 
    return this.service.update(id, dto); 
  }

  @Delete(':id') 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  @ApiResponse({ 
    status: 200,
    schema: { type: 'object', example: { message: 'Brand deleted successfully' } } 
  })
  @ApiResponse({ 
    status: 404, 
    schema: { type: 'object', example: { statusCode: 404, message: 'Brand not found', error: 'Not Found' } } 
  })
  @ApiResponse({ 
    status: 409, 
    schema: { type: 'object', example: { statusCode: 409, message: 'Cannot delete, brand is in use', error: 'Conflict' } } 
  })
  remove(@Param('id', ParseUUIDPipe) id: string) { 
    return this.service.remove(id); 
  }

  @Get('body-types/:bodyType/brands')
  @ApiParam({
    name: 'bodyType',
    enum: ['sedan', 'suv', 'hatchback', 'coupe', 'pickup', 'van', 'convertible'],
  })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      example: {
        bodyType: 'sedan',
        brands: [
          {
            id: 'uuid-brand-1',
            name: 'Toyota',
            models: [
              { id: 'uuid-model-1', name: 'Corolla' },
              { id: 'uuid-model-2', name: 'Camry' },
            ],
          },
          {
            id: 'uuid-brand-2',
            name: 'Hyundai',
            models: [
              { id: 'uuid-model-3', name: 'Elantra' },
            ],
          },
        ],
      },
    },
  })
  @ApiResponse({
    status: 400,
    schema: {
      type: 'object',
      example: {
        statusCode: 400,
        message: 'Invalid body type. Must be one of: sedan, suv, hatchback, coupe, pickup, van, convertible',
        error: 'Bad Request',
      },
    },
  })
  async getBrandsByBodyType(@Param('bodyType') bodyType: string) {
    return this.service.getBrandsByBodyType(bodyType);
  }
}