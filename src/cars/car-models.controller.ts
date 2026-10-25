import { Body, Controller, Delete, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CreateCarModelDto } from './create-car-model.dto';
import { UpdateCarModelDto } from './update-car-model.dto';
import { CarModelsService } from './car-models.service';
import { RolesGuard } from 'src/auth/guards/ roles.guard';

@ApiTags('Cars')
@Controller('cars/brands/:brandId/models')
export class CarModelsController {
  constructor(private readonly service: CarModelsService) {}

  @Post() 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  create(@Param('brandId', ParseUUIDPipe) brandId: string, @Body() dto: CreateCarModelDto) {
    return this.service.create(brandId, dto);
  }

  @Patch(':id') 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCarModelDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id') 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  remove(@Param('id', ParseUUIDPipe) id: string) {
    return this.service.remove(id);
  }
}