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
import { CreateDistrictDto, UpdateDistrictDto } from './create-location.dto';

@ApiTags('Locations')
@Controller('locations/governorates/:governorateId/districts')
export class DistrictsController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all districts for a specific governorate' })
  @ApiParam({ name: 'governorateId', type: Number, example: 1 })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'array',
      example: [{ id: 101, name: 'As-Suwayda District', governorateId: 1 }],
    },
  })
  findAllByGovernorate(
    @Param('governorateId', ParseIntPipe) governorateId: number,
  ) {
    return this.service.findAllDistricts(governorateId);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific district by ID' })
  @ApiParam({ name: 'id', type: Number, example: 101 })
  @ApiResponse({ status: 200, description: 'District found successfully' })
  @ApiResponse({ status: 404, description: 'District not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneDistrict(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Create a new district (Admin only)' })
  @ApiParam({ name: 'governorateId', type: Number })
  @ApiBody({ type: CreateDistrictDto })
  @ApiResponse({ status: 201, description: 'District created successfully' })
  create(
    @Param('governorateId', ParseIntPipe) governorateId: number,
    @Body() dto: CreateDistrictDto,
  ) {
    dto.governorateId = governorateId; // Ensure consistency with the URL parameter
    return this.service.createDistrict(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Update a district (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateDistrictDto })
  @ApiResponse({ status: 200, description: 'District updated successfully' })
  @ApiResponse({ status: 404, description: 'District not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDistrictDto,
  ) {
    return this.service.updateDistrict(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Delete a district (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'District deleted successfully' })
  @ApiResponse({ status: 404, description: 'District not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeDistrict(id);
  }
}
