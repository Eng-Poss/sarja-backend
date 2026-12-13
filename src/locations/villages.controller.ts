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
import { CreateVillageDto, UpdateVillageDto } from './create-location.dto';
import { GetLocationsQueryDto } from './get-locations-query.dto';
import { LocationsService } from './locations.service';

@ApiTags('Locations')
@Controller('locations/districts/:districtId/villages')
export class VillagesController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  @ApiOperation({
    summary: 'Get paginated villages/neighborhoods for a specific district',
  })
  @ApiParam({ name: 'districtId', type: Number, example: 101 })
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
          villages: [{ id: 10101, name: 'السويداء', districtId: 101 }],
          pagination: { total: 1, page: 1, limit: 20, totalPages: 1 },
        },
      },
    },
  })
  findAllByDistrict(
    @Param('districtId', ParseIntPipe) districtId: number,
    @Query() query: GetLocationsQueryDto,
  ) {
    return this.service.findAllVillages(districtId, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific village/neighborhood by ID' })
  @ApiParam({ name: 'id', type: Number, example: 10101 })
  @ApiResponse({ status: 200, description: 'Village found successfully' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  findOne(
    @Param('districtId', ParseIntPipe) districtId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.findOneVillage(id, districtId);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Create a new village/neighborhood (Admin only)' })
  @ApiParam({ name: 'districtId', type: Number })
  @ApiBody({ type: CreateVillageDto })
  @ApiResponse({ status: 201, description: 'Village created successfully' })
  create(
    @Param('districtId', ParseIntPipe) districtId: number,
    @Body() dto: CreateVillageDto,
  ) {
    dto.districtId = districtId;
    return this.service.createVillage(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update a village/neighborhood (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateVillageDto })
  @ApiResponse({ status: 200, description: 'Village updated successfully' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  update(
    @Param('districtId', ParseIntPipe) districtId: number,
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateVillageDto,
  ) {
    return this.service.updateVillage(id, dto, districtId);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete a village/neighborhood (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Village deleted successfully' })
  @ApiResponse({ status: 404, description: 'Village not found' })
  remove(
    @Param('districtId', ParseIntPipe) districtId: number,
    @Param('id', ParseIntPipe) id: number,
  ) {
    return this.service.removeVillage(id, districtId);
  }
}
