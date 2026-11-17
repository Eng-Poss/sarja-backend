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
    description: `Send as multipart/form-data:
- **data**: Stringified JSON string representing CreateListingDto.
- **images**: Array of image files (up to 20 images).

**Business Rules for Front-End:**
1. **Price Currency**: Must be either \`"Dollar"\` or \`"lira"\`.
2. **Listing Type**: Must be \`"buy"\`, \`"rental"\`, or \`"investment"\`.
3. **Cars**:
   - If \`mechanicalCondition\` is \`"used_parts"\`, **\`usedPartsDetails\`** is required to describe replaced/repaired parts.
   - If \`mechanicalCondition\` is \`"clean"\`, omit \`usedPartsDetails\`.
4. **Real Estate Categories**:
   - **Lands / Agricultural**: Provide \`areaLand\` and \`ownershipId\` (omit floors/rooms).
   - **Apartments / Offices / Shops / Showrooms**: Provide \`floorNumber\` and \`areaResidential\`.
   - **Villas / Independent Houses**: Provide \`totalFloors\`, \`areaLand\`, \`areaResidential\`, and \`rooms\`.`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['data'],
      properties: {
        data: {
          type: 'string',
          description: 'Stringified JSON of CreateListingDto. Choose one of the examples below.',
          example: JSON.stringify(
            {
              title: '2018 Kia Cerato',
              description: 'Personal use with regular maintenance history.',
              listingType: 'buy',
              categoryId: '21e3b52f-4bd8-493b-a73c-2b4c6815c79a',
              price: {
                Currency: 'Dollar',
                Value: 12500,
              },
              carDetail: {
                company: 'Kia',
                model: 'Cerato',
                brandId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                modelId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                bodyType: 'sedan',
                year: 2018,
                odometer: 120000,
                registrationType: 'old',
                transmission: 'automatic',
                fuelType: 'gasoline',
                mechanicalCondition: 'used_parts',
                usedPartsDetails: 'Replaced engine in 2023, new front shock absorbers',
                governorateId: 1,
                districtId: 101,
                villageId: 10101,
                landmark: 'Near Al-Bassel Roundabout',
              },
            },
            null,
            2,
          ),
        },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Optional image files (max 20)',
        },
      },
    },
    examples: {
      '1. Car (used parts)': {
        summary: 'Car with replaced/repaired parts (used_parts)',
        description: 'Requires usedPartsDetails explaining replaced parts',
        value: {
          data: JSON.stringify(
            {
              title: '2018 Kia Cerato',
              description: 'Personal use with regular maintenance history.',
              listingType: 'buy',
              categoryId: '21e3b52f-4bd8-493b-a73c-2b4c6815c79a',
              price: {
                Currency: 'Dollar',
                Value: 12500,
              },
              carDetail: {
                company: 'Kia',
                model: 'Cerato',
                brandId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                modelId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                bodyType: 'sedan',
                year: 2018,
                odometer: 120000,
                registrationType: 'old',
                transmission: 'automatic',
                fuelType: 'gasoline',
                mechanicalCondition: 'used_parts',
                usedPartsDetails: 'Replaced engine in 2023, new front shock absorbers',
                governorateId: 1,
                districtId: 101,
                villageId: 10101,
                landmark: 'Near Al-Bassel Roundabout',
              },
            },
            null,
            2,
          ),
        },
      },
      '2. Car (clean)': {
        summary: 'Car in clean condition (clean)',
        description: 'Clean condition without part replacement (usedPartsDetails omitted)',
        value: {
          data: JSON.stringify(
            {
              title: '2022 Hyundai Tucson',
              description: 'Factory condition with zero paint or part replacements.',
              listingType: 'buy',
              categoryId: '21e3b52f-4bd8-493b-a73c-2b4c6815c79a',
              price: {
                Currency: 'Dollar',
                Value: 24000,
              },
              carDetail: {
                company: 'Hyundai',
                model: 'Tucson',
                brandId: 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
                modelId: 'b2c3d4e5-f6a7-8901-bcde-f12345678901',
                bodyType: 'suv',
                year: 2022,
                odometer: 35000,
                registrationType: 'new',
                transmission: 'automatic',
                fuelType: 'gasoline',
                mechanicalCondition: 'clean',
                governorateId: 1,
                districtId: 101,
                villageId: 10101,
              },
            },
            null,
            2,
          ),
        },
      },
      '3. Real Estate - Land': {
        summary: 'Agricultural or bare land',
        description: 'Land listing using areaLand and ownershipId (no floorNumber or rooms)',
        value: {
          data: JSON.stringify(
            {
              title: 'Agricultural Land with Olive Trees',
              description: 'Fertile land with water well and electricity available.',
              listingType: 'buy',
              categoryId: 'bf2d63dd-4a34-4cb4-a70d-8bbcd1c1c550',
              price: {
                Currency: 'Dollar',
                Value: 45000,
              },
              realEstateDetail: {
                subCategoryId: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
                ownershipId: 'd4e5f6a7-b8c9-0123-def1-234567890123',
                areaLand: 5000,
                governorateId: 1,
                districtId: 101,
                villageId: 10101,
                landmark: 'Main Farm Road',
                latitude: 32.7089,
                longitude: 36.5668,
              },
            },
            null,
            2,
          ),
        },
      },
      '4. Real Estate - Commercial Shop / Showroom': {
        summary: 'Commercial shop or showroom for rent',
        description: 'Uses floorNumber, areaResidential, and price in lira',
        value: {
          data: JSON.stringify(
            {
              title: 'Commercial Shop / Showroom for Rent',
              description: 'Wide glass facade in a prime commercial location.',
              listingType: 'rental',
              categoryId: 'bf2d63dd-4a34-4cb4-a70d-8bbcd1c1c550',
              price: {
                Currency: 'lira',
                Value: 6000000,
              },
              realEstateDetail: {
                subCategoryId: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
                ownershipId: 'd4e5f6a7-b8c9-0123-def1-234567890123',
                areaResidential: 90,
                floorNumber: 1,
                governorateId: 1,
                districtId: 101,
                villageId: 10101,
                street: 'Al-Nasr Street',
                landmark: 'Opposite Bemo Bank',
              },
            },
            null,
            2,
          ),
        },
      },
      '5. Real Estate - Villa / House': {
        summary: 'Villa or independent house',
        description: 'Uses totalFloors, areaLand, areaResidential, and rooms',
        value: {
          data: JSON.stringify(
            {
              title: 'Independent 2-Floor Villa with Garden',
              description: 'Modern build with private garage and surrounding garden.',
              listingType: 'buy',
              categoryId: 'bf2d63dd-4a34-4cb4-a70d-8bbcd1c1c550',
              price: {
                Currency: 'Dollar',
                Value: 180000,
              },
              realEstateDetail: {
                subCategoryId: 'c3d4e5f6-a7b8-9012-cdef-123456789012',
                ownershipId: 'd4e5f6a7-b8c9-0123-def1-234567890123',
                areaLand: 600,
                areaResidential: 320,
                totalFloors: 2,
                rooms: 6,
                governorateId: 1,
                districtId: 101,
                villageId: 10101,
                landmark: 'Old Al-Qurayya Road',
              },
            },
            null,
            2,
          ),
        },
      },
    },
  })
  @ApiResponse({
    status: 201,
    description: 'Listing created successfully',
    schema: {
      example: {
        message: 'Listing created successfully',
        data: {
          listing: {
            id: '6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab',
            title: '2018 Kia Cerato',
            status: 'pending',
            listingType: 'buy',
            price: { Currency: 'Dollar', Value: 12500 },
            images: ['/uploads/image-1.jpg'],
            createdAt: '2026-11-17T12:00:00.000Z',
          },
        },
      },
    },
  })
  @ApiResponse({
    status: 400,
    description: 'Validation failed or invalid JSON in "data" field',
    schema: {
      example: {
        statusCode: 400,
        message: 'Invalid JSON format in "data" field',
        code: 'VALIDATION_ERROR',
      },
    },
  })
  @ApiResponse({
    status: 401,
    description: 'Unauthorized: Missing or invalid token',
    schema: {
      example: {
        statusCode: 401,
        message: 'Unauthorized',
      },
    },
  })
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
