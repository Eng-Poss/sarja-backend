import { Body, Controller, Delete, Get, Param, ParseUUIDPipe, Patch, Post, UseGuards } from '@nestjs/common';
import { ApiTags } from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { CarBrandsService } from './car-brands.service';
import { CreateCarBrandDto } from './create-car-brand.dto';
import { UpdateCarBrandDto } from './update-car-brand.dto';
import { RolesGuard } from 'src/auth/guards/ roles.guard';

@ApiTags('Cars')
@Controller('cars/brands')
export class CarBrandsController {
  constructor(private readonly service: CarBrandsService) {}

  @Get()
  findAll() { 
    return this.service.findAll(); 
  }

  @Post() 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  create(@Body() dto: CreateCarBrandDto) { 
    return this.service.create(dto); 
  }

  @Patch(':id') 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  update(@Param('id', ParseUUIDPipe) id: string, @Body() dto: UpdateCarBrandDto) { 
    return this.service.update(id, dto); 
  }

  @Delete(':id') 
  @UseGuards(JwtAuthGuard, RolesGuard) 
  @Roles(UserRole.admin)
  remove(@Param('id', ParseUUIDPipe) id: string) { 
    return this.service.remove(id); 
  }
}