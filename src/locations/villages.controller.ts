import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { LocationsService } from './locations.service';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CreateVillageDto, UpdateVillageDto } from './create-location.dto';

@ApiTags('Locations')
@Controller('locations/districts/:districtId/villages')
export class VillagesController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get all villages/neighborhoods for a specific district',
  })
  @ApiParam({ name: 'districtId', type: Number, example: 101 })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'array',
      example: [{ id: 10101, name: 'As-Suwayda', districtId: 101 }],
    },
  })
  findAllByDistrict(@Param('districtId', ParseIntPipe) districtId: number) {
    return this.service.findAllVillages(districtId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific village/neighborhood by ID' })
  @ApiParam({ name: 'id', type: Number, example: 10101 })
  @ApiResponse({ status: 200, description: 'Village found successfully' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneVillage(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Create a new village/neighborhood (Admin only)' })
  @ApiParam({ name: 'districtId', type: Number })
  @ApiBody({ type: CreateVillageDto })
  @ApiResponse({ status: 201, description: 'Village created successfully' })
  create(
    @Param('districtId', ParseIntPipe) districtId: number,
    @Body() dto: CreateVillageDto,
  ) {
    dto.districtId = districtId; // Ensure consistency with the URL parameter
    return this.service.createVillage(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Update a village/neighborhood (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateVillageDto })
  @ApiResponse({ status: 200, description: 'Village updated successfully' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  update(@Param('id', ParseIntPipe) id: number, @Body() dto: UpdateVillageDto) {
    return this.service.updateVillage(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Delete a village/neighborhood (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Village deleted successfully' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeVillage(id);
  }
}
