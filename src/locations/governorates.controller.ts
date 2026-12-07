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
import { LocationsService } from './locations.service';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import {
  CreateGovernorateDto,
  UpdateGovernorateDto,
} from './create-location.dto';
import { GetGovernoratesQueryDto } from './get-locations-query.dto';

@ApiTags('Locations')
@Controller('locations/governorates')
export class GovernoratesController {
  constructor(private readonly service: LocationsService) {}

  @Get()
  @ApiOperation({ summary: 'Get all governorates' })
  @ApiQuery({ name: 'includeDistricts', required: false, type: String })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiResponse({
    status: 200,
    schema: {
      type: 'array',
      example: [
        { id: 1, name: 'السويداء' },
        { id: 2, name: 'دمشق' },
      ],
    },
  })
  findAll(@Query() query: GetGovernoratesQueryDto) {
    return this.service.findAllGovernorates(query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get a specific governorate by ID' })
  @ApiParam({ name: 'id', type: Number, example: 1 })
  @ApiResponse({ status: 200, description: 'Governorate found successfully' })
  @ApiResponse({ status: 404, description: 'Governorate not found' })
  findOne(@Param('id', ParseIntPipe) id: number) {
    return this.service.findOneGovernorate(id);
  }

  @Post()
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Create a new governorate (Admin only)' })
  @ApiBody({ type: CreateGovernorateDto })
  @ApiResponse({ status: 201, description: 'Governorate created successfully' })
  create(@Body() dto: CreateGovernorateDto) {
    return this.service.createGovernorate(dto);
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Update a governorate (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiBody({ type: UpdateGovernorateDto })
  @ApiResponse({ status: 200, description: 'Governorate updated successfully' })
  @ApiResponse({ status: 404, description: 'Governorate not found' })
  update(
    @Param('id', ParseIntPipe) id: number,
    @Body() dto: UpdateGovernorateDto,
  ) {
    return this.service.updateGovernorate(id, dto);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard, RolesGuard)
  @Roles(UserRole.admin)
  @ApiOperation({ summary: 'Delete a governorate (Admin only)' })
  @ApiParam({ name: 'id', type: Number })
  @ApiResponse({ status: 200, description: 'Governorate deleted successfully' })
  @ApiResponse({ status: 404, description: 'Governorate not found' })
  remove(@Param('id', ParseIntPipe) id: number) {
    return this.service.removeGovernorate(id);
  }
}
