import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { CarClass, UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CarModelsService } from './car-models.service';
import { CreateCarModelDto } from './create-car-model.dto';
import { UpdateCarModelDto } from './update-car-model.dto';

@ApiTags('Cars')
@Controller('cars/brands/:brandId/models')
export class CarModelsController {
  constructor(private readonly service: CarModelsService) {}

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { name: { type: 'string', example: 'Corolla' } },
      required: ['name'],
      example: { name: 'Corolla' },
    },
  })
  @ApiResponse({
    status: 201,
    schema: {
      type: 'object',
      example: {
        id: 'uuid-new-model',
        brandId: 'uuid-brand-1',
        name: 'Corolla',
        createdAt: '2026-10-25T10:00:00.000Z',
        updatedAt: '2026-10-25T10:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 404,
    schema: {
      type: 'object',
      example: {
        statusCode: 404,
        message: 'Brand not found',
        error: 'Not Found',
      },
    },
  })
  @ApiResponse({
    status: 409,
    schema: {
      type: 'object',
      example: {
        statusCode: 409,
        message: 'Model already exists for this brand',
        error: 'Conflict',
      },
    },
  })
  create(
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Body() dto: CreateCarModelDto,
  ) {
    return this.service.create(brandId, dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiBody({
    schema: {
      type: 'object',
      properties: { name: { type: 'string', example: 'Corolla (Updated)' } },
      required: ['name'],
      example: { name: 'Corolla (Updated)' },
    },
  })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      example: {
        id: 'uuid-model-1',
        brandId: 'uuid-brand-1',
        name: 'Corolla (Updated)',
        createdAt: '2026-10-25T10:00:00.000Z',
        updatedAt: '2026-10-25T11:00:00.000Z',
      },
    },
  })
  @ApiResponse({
    status: 404,
    schema: {
      type: 'object',
      example: {
        statusCode: 404,
        message: 'Model not found',
        error: 'Not Found',
      },
    },
  })
  @ApiResponse({
    status: 409,
    schema: {
      type: 'object',
      example: {
        statusCode: 409,
        message: 'Model name already in use',
        error: 'Conflict',
      },
    },
  })
  update(
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCarModelDto,
  ) {
    return this.service.update(brandId, id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      example: { message: 'Model deleted successfully' },
    },
  })
  @ApiResponse({
    status: 404,
    schema: {
      type: 'object',
      example: {
        statusCode: 404,
        message: 'Model not found',
        error: 'Not Found',
      },
    },
  })
  @ApiResponse({
    status: 409,
    schema: {
      type: 'object',
      example: {
        statusCode: 409,
        message: 'Cannot delete, model is in use',
        error: 'Conflict',
      },
    },
  })
  remove(
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.service.remove(brandId, id);
  }

  @Get()
  @ApiQuery({ name: 'bodyType', required: false, enum: CarClass })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'array',
      example: [
        {
          id: 'uuid-corolla',
          name: 'Corolla',
          bodyTypes: ['sedan', 'hatchback'],
        },
        { id: 'uuid-camry', name: 'Camry', bodyTypes: ['sedan'] },
      ],
    },
  })
  findAllByBrand(
    @Param('brandId', ParseUUIDPipe) brandId: string,
    @Query('bodyType') bodyType?: string,
  ) {
    return this.service.findAllByBrand(brandId, bodyType);
  }
}
