import {
  Controller,
  UseGuards,
  Post,
  Get,
  Patch,
  Delete,
  Body,
  Query,
  Param,
  ParseUUIDPipe,
  Logger,
  Req,
  BadRequestException,
  UploadedFiles,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ListingService } from './listing.service';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
import { CreateListingDto } from './dto/create-listing.dto';
import { GetListingsDto } from './dto/get-listing.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { FilesInterceptor } from '@nestjs/platform-express';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { multerConfig } from 'src/images/config/multer.config';
import { GetPublicRealEstateDto } from './dto/get-public-real-estate.dto';
import { GetPublicCarDto } from './dto/get-public-car.dto';
import {
  Currency,
  ListingType,
  Transmission,
  MechanicalCondition,
  RegistrationType,
  FuelType,
  CarClass,
} from '@prisma/client';

@ApiTags('Listings')
@Controller('listings')
export class ListingController {
  private readonly logger = new Logger(ListingController.name);

  constructor(private readonly listingService: ListingService) {}

  // =========================================================================
  // 🌍 1. PUBLIC ENDPOINTS (Guest Access)
  // =========================================================================

  @Get()
  @ApiOperation({ summary: 'Get public listings' })
  getAllListings(@Query() query: GetListingsDto) {
    return this.listingService.getAllListings(query);
  }
  @Get('real-estate')
  @ApiOperation({ summary: 'Get approved real estate listings' })
  @ApiQuery({ name: 'listingType', required: false, enum: ListingType })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'currency', required: false, enum: Currency })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'ownershipId', required: false, type: String })
  @ApiQuery({ name: 'minArea', required: false, type: Number })
  @ApiQuery({ name: 'maxArea', required: false, type: Number })
  @ApiQuery({ name: 'region', required: false, type: String })
  @ApiQuery({ name: 'village', required: false, type: String })
  @ApiQuery({ name: 'rooms', required: false, type: Number })
  @ApiQuery({ name: 'isFeatured', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getRealEstateListings(@Query() query: GetPublicRealEstateDto) {
    return this.listingService.getRealEstateListings(query);
  }

  @Get('cars')
  @ApiOperation({ summary: 'Get approved car listings' })
  @ApiQuery({ name: 'listingType', required: false, enum: ListingType })
  @ApiQuery({ name: 'brandId', required: false, type: String })       
  @ApiQuery({ name: 'modelId', required: false, type: String })      
  @ApiQuery({ name: 'bodyType', required: false, enum: CarClass })      
  @ApiQuery({ name: 'minYear', required: false, type: Number })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'currency', required: false, enum: Currency })
  @ApiQuery({ name: 'search', required: false, type: String })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'company', required: false, type: String })
  @ApiQuery({ name: 'model', required: false, type: String })
  @ApiQuery({ name: 'minYear', required: false, type: Number })
  @ApiQuery({ name: 'maxYear', required: false, type: Number })
  @ApiQuery({ name: 'transmission', required: false, enum: Transmission })
  @ApiQuery({ name: 'carClass', required: false, type: String })
  @ApiQuery({
    name: 'mechanicalCondition',
    required: false,
    enum: MechanicalCondition,
  })
  @ApiQuery({
    name: 'registrationType',
    required: false,
    enum: RegistrationType,
  })
  @ApiQuery({ name: 'fuelType', required: false, enum: FuelType })
  @ApiQuery({ name: 'isFeatured', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getCarListings(@Query() query: GetPublicCarDto) {
    return this.listingService.getCarListings(query);
  }

  @Get('mine')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get my listings' })
  getMyListings(@CurrentUser() user: JwtPayload) {
    return this.listingService.getMyListings(user.sub);
  }

  @Get(':id')
  @ApiOperation({ summary: 'Get listing details by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  getListingById(@Param('id', ParseUUIDPipe) id: string) {
    return this.listingService.getListingById(id);
  }

  // =========================================================================
  // 🔒 2. PROTECTED ENDPOINTS (Authenticated Users)
  // =========================================================================

  @Post()
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('access-token')
  @UseInterceptors(FilesInterceptor('images', 20, multerConfig)) 
  @ApiConsumes('multipart/form-data') 
  @ApiOperation({
    summary: 'Create new listing with optional images',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'string',
          example:
            '{"title":"2020 Toyota Corolla","description":"Excellent condition, single owner, regular maintenance.","price":{"Currency":"Dollar","Value":20000},"isNegotiable":true,"priceOnCall":false,"listingType":"buy","categoryId":"21e3b52f-4bd8-493b-a73c-2b4c6815c79a","carDetail":{"brandId":"uuid-brand","modelId":"uuid-model","bodyType":"sedan","odometer":50000,"registrationType":"old","transmission":"automatic","mechanicalCondition":"clean"}}',
        },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
        },
      },
    },
  })
  @ApiResponse({ status: 201, description: 'Listing created successfully' })
  async createListing(
    @CurrentUser() user: JwtPayload,
    @Body('data') dataString: string, 
    @UploadedFiles() files: Express.Multer.File[], 
    @Req() req: any,
  ) {
    let dto: CreateListingDto;
    try {
      dto = JSON.parse(dataString);
    } catch (error) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid JSON format in "data" field',
      });
    }

    const result = await this.listingService.createListingWithImages(
      user.sub,
      dto,
      files,
    );

    const ip = (req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress) as string;
    this.logger.log(
      `➕ CREATE_LISTING_WITH_IMAGES | User: ${user.sub} | Listing ID: ${result.data.listing.id} | Images: ${files?.length || 0} | IP: ${ip}`,
    );

    return result;
  }

  @Patch(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update listing' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async updateListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateListingDto,
    @Req() req: any,
  ) {
    const ip = (req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress) as string;
    this.logger.log(
      `✏️ UPDATE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`,
    );
    return this.listingService.updateListing(id, user.sub, dto);
  }

  @Patch(':id/submit')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Resubmit rejected listing' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async submitListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Req() req: any,
  ) {
    const ip = (req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress) as string;
    this.logger.log(
      `🔄 SUBMIT_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`,
    );
    return this.listingService.submitListing(id, user.sub);
  }

  @Delete(':id')
  @UseGuards(AuthGuard('jwt'))
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete listing' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async deleteListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Req() req: any,
  ) {
    const ip = (req.headers['x-forwarded-for'] ||
      req.socket.remoteAddress) as string;
    this.logger.warn(
      `🗑️ DELETE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`,
    );
    return this.listingService.deleteListing(id, user.sub);
  }
}
