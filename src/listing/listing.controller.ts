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
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { ListingService } from "./listing.service";
import { CurrentUser } from "src/auth/decorators/current-user.decorator";
import type { JwtPayload } from "src/auth/types/jwt-payload.type";
import { CreateListingDto } from "./dto/create-listing.dto";
import { GetListingsDto } from "./dto/get-listing.dto";
import { UpdateListingDto } from "./dto/update-listing.dto";
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";
import { FilesInterceptor } from "@nestjs/platform-express";
import { ErrorCode } from "src/common/errors/error-codes.enum";
import { multerConfig } from "src/images/config/multer.config";

@ApiTags("Listings")
@Controller("listings")
export class ListingController {
  private readonly logger = new Logger(ListingController.name);

  constructor(private readonly listingService: ListingService) {}

  // =========================================================================
  // 🌍 1. PUBLIC ENDPOINTS (Guest Access)
  // =========================================================================

  @Get()
  @ApiOperation({ summary: "Get public listings" })
  getAllListings(@Query() query: GetListingsDto) {
    return this.listingService.getAllListings(query);
  }

  @Get('real-estate')
  @ApiOperation({ summary: 'Get approved real estate listings' })
  getRealEstateListings(@Query() query: GetListingsDto) {
    return this.listingService.getRealEstateListings(query);
  }

  @Get('cars')
  @ApiOperation({ summary: 'Get approved car listings' })
  getCarListings(@Query() query: GetListingsDto) {
    return this.listingService.getCarListings(query);
  }

  // 🔥 هام جداً: المسارات الثابتة المحمية يجب أن تأتي قبل :id
  @Get("mine")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Get my listings" })
  getMyListings(@CurrentUser() user: JwtPayload) {
    return this.listingService.getMyListings(user.sub);
  }

  // 🔥 المسار الديناميكي يجب أن يكون آخر مسار GET
  @Get(":id")
  @ApiOperation({ summary: "Get listing details by ID" })
  @ApiParam({ name: "id", format: "uuid" })
  getListingById(@Param("id", ParseUUIDPipe) id: string) {
    return this.listingService.getListingById(id);
  }

  // =========================================================================
  // 🔒 2. PROTECTED ENDPOINTS (Authenticated Users)
  // =========================================================================

  @Post()
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @UseInterceptors(FilesInterceptor('images', 20, multerConfig)) // 🔥 قبول حتى 20 صورة
  @ApiConsumes('multipart/form-data') // 🔥 إعلام Swagger أن هذا النموذج يقبل ملفات ونصوص
  @ApiOperation({ 
    summary: "Create new listing with optional images", 
    description: "Creates a listing and optionally uploads images in one single request." 
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        data: {
          type: 'string',
          description: 'Stringified JSON of CreateListingDto (يجب استخدام JSON.stringify في الفرونت)',
          example: '{"title":"سيارة نظيفة","price":20000,"listingType":"buy","categoryId":"21e3b52f-4bd8-493b-a73c-2b4c6815c79a","carDetail":{"company":"Toyota","model":"Corolla","year":2020,"odometer":50000,"registrationType":"old","transmission":"automatic","mechanicalCondition":"clean"}}'
        },
        images: {
          type: 'array',
          items: { type: 'string', format: 'binary' },
          description: 'Optional: Array of image files (max 20)'
        }
      }
    }
  })
  @ApiResponse({ status: 201, description: "Listing created successfully" })
  async createListing(
    @CurrentUser() user: JwtPayload,
    @Body('data') dataString: string, // 🔥 استقبال بيانات الإعلان كـ نص
    @UploadedFiles() files: Express.Multer.File[], // 🔥 استقبال الصور
    @Req() req: any
  ) {
    // 1. تحويل النص إلى كائن JSON
    let dto: CreateListingDto;
    try {
      dto = JSON.parse(dataString);
    } catch (error) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Invalid JSON format in "data" field',
      });
    }

    // 2. استدعاء الدالة الجديدة التي تدمج الإنشاء مع رفع الصور
    const result = await this.listingService.createListingWithImages(user.sub, dto, files);
    
    // 3. التتبع (Logging)
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`➕ CREATE_LISTING_WITH_IMAGES | User: ${user.sub} | Listing ID: ${result.data.listing.id} | Images: ${files?.length || 0} | IP: ${ip}`);
    
    return result;
  }
  
  @Patch(":id")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Update listing" })
  @ApiParam({ name: "id", format: "uuid" })
  async updateListing(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Body() dto: UpdateListingDto, @Req() req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`✏️ UPDATE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`);
    return this.listingService.updateListing(id, user.sub, dto);
  }

  @Patch(":id/submit")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Resubmit rejected listing" })
  @ApiParam({ name: "id", format: "uuid" })
  async submitListing(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Req() req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`🔄 SUBMIT_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`);
    return this.listingService.submitListing(id, user.sub);
  }

  @Delete(":id")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Delete listing" })
  @ApiParam({ name: "id", format: "uuid" })
  async deleteListing(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Req() req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`🗑️ DELETE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`);
    return this.listingService.deleteListing(id, user.sub);
  }
}