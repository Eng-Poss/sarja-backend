import {
  BadRequestException,
  Body,
  Controller,
  Delete,
  Get,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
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
import {
  CarClass,
  Currency,
  FuelType,
  ListingType,
  MechanicalCondition,
  RegistrationType,
  Transmission,
} from '@prisma/client';
import { plainToInstance } from 'class-transformer';
import { validate, ValidationError } from 'class-validator';
import type { Request } from 'express';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { OptionalJwtAuthGuard } from 'src/auth/guards/optional-jwt-auth.guard';
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { RateLimit } from 'src/common/guards/rate-limit.guard';
import { getClientIp } from 'src/common/utils/request.util';
import { multerConfig } from 'src/images/config/multer.config';
import { CreateListingDto } from './dto/create-listing.dto';
import { GetListingsDto } from './dto/get-listing.dto';
import { GetPublicCarDto } from './dto/get-public-car.dto';
import { GetPublicRealEstateDto } from './dto/get-public-real-estate.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { ListingService } from './listing.service';

@ApiTags('Listings')
@Controller('listings')
export class ListingController {
  private readonly logger = new Logger(ListingController.name);

  constructor(private readonly listingService: ListingService) {}

  private flattenValidationErrors(errors: ValidationError[]): string[] {
    const messages: string[] = [];
    for (const err of errors) {
      if (err.constraints) {
        messages.push(...Object.values(err.constraints));
      }
      if (err.children && err.children.length > 0) {
        messages.push(...this.flattenValidationErrors(err.children));
      }
    }
    return messages;
  }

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
  @ApiQuery({ name: 'subCategoryId', required: false, type: String })
  @ApiQuery({ name: 'ownershipId', required: false, type: String })
  @ApiQuery({ name: 'minArea', required: false, type: Number })
  @ApiQuery({ name: 'maxArea', required: false, type: Number })
  @ApiQuery({ name: 'rooms', required: false, type: Number })
  @ApiQuery({ name: 'floorNumber', required: false, type: Number })
  @ApiQuery({ name: 'totalFloors', required: false, type: Number })
  @ApiQuery({ name: 'governorateId', required: false, type: Number })
  @ApiQuery({ name: 'districtId', required: false, type: Number })
  @ApiQuery({ name: 'villageId', required: false, type: Number })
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
  @ApiQuery({ name: 'governorateId', required: false, type: Number })
  @ApiQuery({ name: 'districtId', required: false, type: Number })
  @ApiQuery({ name: 'villageId', required: false, type: Number })
  @ApiQuery({ name: 'isFeatured', required: false, type: String })
  @ApiQuery({ name: 'page', required: false, type: Number })
  @ApiQuery({ name: 'limit', required: false, type: Number })
  getCarListings(@Query() query: GetPublicCarDto) {
    return this.listingService.getCarListings(query);
  }

  @Get('mine')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Get my listings' })
  getMyListings(@CurrentUser() user: JwtPayload) {
    return this.listingService.getMyListings(user.sub);
  }

  @Get(':id')
  @UseGuards(OptionalJwtAuthGuard)
  @ApiOperation({ summary: 'Get listing details by ID' })
  @ApiParam({ name: 'id', format: 'uuid' })
  getListingById(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user?: JwtPayload,
  ) {
    return this.listingService.getListingById(id, user);
  }

  @Post()
  @UseGuards(JwtAuthGuard)
  @RateLimit({ limit: 15, windowSeconds: 60 })
  @ApiBearerAuth('access-token')
  @UseInterceptors(FilesInterceptor('images', 20, multerConfig))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary: 'Create new listing with optional images',
    description: `Send request as **multipart/form-data**:`,
  })
  @ApiBody({
    schema: {
      type: 'object',
      required: ['data'],
      properties: {
        data: {
          type: 'string',
          description:
            'Stringified JSON of CreateListingDto. Copy any example from the description above.',
        },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Optional image files (max 20)',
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
    @UploadedFiles() uploadedFiles: Express.Multer.File[] | undefined,
    @Req() req: Request,
  ) {
    if (typeof dataString !== 'string' || dataString.trim().length === 0) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid JSON format in "data" field',
      });
    }

    let parsed: unknown;
    try {
      parsed = JSON.parse(dataString);
    } catch {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid JSON format in "data" field',
      });
    }

    if (
      parsed === null ||
      typeof parsed !== 'object' ||
      Array.isArray(parsed)
    ) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid JSON object in "data" field',
      });
    }

    const dto = plainToInstance(CreateListingDto, parsed);
    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    if (errors.length > 0) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: this.flattenValidationErrors(errors),
      });
    }

    const files = uploadedFiles ?? [];
    const result = await this.listingService.createListingWithImages(
      user.sub,
      dto,
      files,
    );

    const ip = getClientIp(req);
    this.logger.log(
      `CREATE_LISTING_WITH_IMAGES | User: ${user.sub} | Listing ID: ${result.data.listing.id} | Images: ${files.length} | IP: ${ip}`,
    );

    return result;
  }

  @Patch(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Update listing' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async updateListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: UpdateListingDto,
    @Req() req: Request,
  ) {
    const ip = getClientIp(req);
    this.logger.log(
      `UPDATE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`,
    );
    return this.listingService.updateListing(id, user.sub, dto);
  }

  @Patch(':id/submit')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Resubmit rejected listing' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async submitListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    const ip = getClientIp(req);
    this.logger.log(
      `SUBMIT_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`,
    );
    return this.listingService.submitListing(id, user.sub);
  }

  @Delete(':id')
  @UseGuards(JwtAuthGuard)
  @ApiBearerAuth('access-token')
  @ApiOperation({ summary: 'Delete listing' })
  @ApiParam({ name: 'id', format: 'uuid' })
  async deleteListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    const ip = getClientIp(req);
    this.logger.warn(
      `DELETE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`,
    );
    return this.listingService.deleteListing(id, user.sub);
  }
}
