import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { CreateDistrictDto, UpdateDistrictDto } from './create-location.dto';
import { GetLocationsQueryDto } from './get-locations-query.dto';
import { LocationsService } from './locations.service';

@ApiTags('Locations')
@Controller('locations/governorates/:governorateId/districts')
export class DistrictsController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get paginated districts for a specific governorate',
  })
  @ApiParam({ name: 'governorateId', type: Number, example: 1 })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 20 })
  @ApiQuery({ name: 'all', required: false, type: String, example: 'false' })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'object',
      example: {
        data: {
          districts: [{ id: 101, name: 'منطقة السويداء', governorateId: 1 }],
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
        },
      },
    },
  })
  findAllByGovernorate(
    @Param('governorateId', ParseIntPipe) governorateId: number,
    @Query() query: GetLocationsQueryDto,
  ) {
    return this.service.findAllDistricts(governorateId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific district by ID' })
  @ApiParam({ name: 'id', type: Number, example: 101 })
  @ApiResponse({ status: 200, description: 'District found successfully' })
  @ApiResponse({ status: 404, description: 'District not found' })
  findOne(
    @Param('governorateId', ParseIntPipe) governorateId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.findOneDistrict(id, governorateId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new district (Admin only)' })
  @ApiParam({ name: 'governorateId', type: Number })
  @ApiBody({ type: CreateDistrictDto })
  @ApiResponse({ status: 201, description: 'District created successfully' })
  create(
    @Param('governorateId', ParseIntPipe) governorateId: number,
    @Body() dto: CreateDistrictDto,
  ) {
    dto.governorateId = governorateId;
    return this.service.createDistrict(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a district (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateDistrictDto })
  @ApiResponse({ status: 200, description: 'District updated successfully' })
  @ApiResponse({ status: 404, description: 'District not found' })
  update(
    @Param('governorateId', ParseIntPipe) governorateId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateDistrictDto,
  ) {
    return this.service.updateDistrict(id, dto, governorateId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a district (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'District deleted successfully' })
  @ApiResponse({ status: 404, description: 'District not found' })
  remove(
    @Param('governorateId', ParseIntPipe) governorateId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.removeDistrict(id, governorateId);
  }
}
