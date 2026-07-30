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
  ApiOperation,
  ApiParam,
  ApiQuery,
  ApiResponse,
  ApiTags,
} from "@nestjs/swagger";

@ApiTags("Listings")
@Controller("listings")
export class ListingController {
  // 🔥 تعريف Logger خاص بمتحكم الإعلانات
  private readonly logger = new Logger(ListingController.name);

  constructor(private readonly listingService: ListingService) {}

  // =========================================================================
  // 🌍 1. PUBLIC ENDPOINTS (Guest Access - No Authentication Required)
  // =========================================================================

  @Get()
  @ApiOperation({
    summary: "Get public listings",
    description: "Returns approved listings with advanced filtering and pagination.",
  })
  @ApiQuery({ name: 'page', required: false, type: Number, example: 1 })
  @ApiQuery({ name: 'limit', required: false, type: Number, example: 10 })
  @ApiQuery({ name: 'search', required: false, type: String, example: 'Toyota' })
  @ApiQuery({ name: 'listingType', required: false, type: String, example: 'buy' })
  @ApiQuery({ name: 'categoryId', required: false, type: String })
  @ApiQuery({ name: 'minPrice', required: false, type: Number })
  @ApiQuery({ name: 'maxPrice', required: false, type: Number })
  @ApiQuery({ name: 'isFeatured', required: false, type: String, example: 'true' })
  @ApiQuery({ name: 'ownershipId', required: false, type: String })
  @ApiQuery({ name: 'minArea', required: false, type: Number })
  @ApiQuery({ name: 'maxArea', required: false, type: Number })
  @ApiQuery({ name: 'region', required: false, type: String, example: 'Damascus' })
  @ApiQuery({ name: 'village', required: false, type: String })
  @ApiQuery({ name: 'company', required: false, type: String, example: 'Toyota' })
  @ApiQuery({ name: 'model', required: false, type: String, example: 'Corolla' })
  @ApiQuery({ name: 'minYear', required: false, type: Number })
  @ApiQuery({ name: 'maxYear', required: false, type: Number })
  @ApiQuery({ name: 'transmission', required: false, type: String, example: 'automatic' })
  @ApiQuery({ name: 'mechanicalCondition', required: false, type: String, example: 'clean' })
  @ApiQuery({ name: 'registrationType', required: false, type: String, example: 'old' })
  @ApiResponse({
    status: 200,
    description: "Listings fetched successfully",
    schema: {
      example: {
        data: {
          listings: [{ id: "uuid", title: "Modern Villa", price: 120000, status: "approved", thumbnail: "https://example.com/villa.jpg" }],
          pagination: { total: 50, page: 1, limit: 10, totalPages: 5 }
        }
      }
    }
  })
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

  @Get(":id")
  @ApiOperation({ summary: "Get listing details by ID", description: "Returns complete details including all images array." })
  @ApiParam({ name: "id", format: "uuid", description: "Listing UUID" })
  @ApiResponse({ status: 200, description: "Listing fetched successfully" })
  @ApiResponse({ status: 404, description: "Listing not found" })
  getListingById(@Param("id", ParseUUIDPipe) id: string) {
    return this.listingService.getListingById(id);
  }

  // =========================================================================
  // 🔒 2. PROTECTED ENDPOINTS (Authenticated Users Only + TRACKING)
  // =========================================================================

  @Post()
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Create new listing", description: "Requires authentication. New listings start with 'pending' status." })
  @ApiBody({ type: CreateListingDto })
  @ApiResponse({ status: 201, description: "Listing created successfully" })
  async createListing(@CurrentUser() user: JwtPayload, @Body() dto: CreateListingDto, @Req() req: any) {
    const result = await this.listingService.createListing(user.sub, dto);
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`➕ CREATE_LISTING | User: ${user.sub} | Listing ID: ${result.data.listing.id} | IP: ${ip}`);
    return result;
  }

  @Get("mine")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Get my listings", description: "Returns all listings created by the authenticated user." })
  @ApiResponse({ status: 200, description: "User listings fetched successfully" })
  getMyListings(@CurrentUser() user: JwtPayload) {
    return this.listingService.getMyListings(user.sub);
  }

  @Patch(":id")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Update listing", description: "Only the owner can update. Status returns to 'pending' after update." })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiResponse({ status: 200, description: "Listing updated successfully" })
  async updateListing(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Body() dto: UpdateListingDto, @Req() req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`✏️ UPDATE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`);
    return this.listingService.updateListing(id, user.sub, dto);
  }

  @Patch(":id/submit")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Resubmit rejected listing", description: "Allows the owner to resubmit a rejected listing for review." })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiResponse({ status: 200, description: "Listing submitted successfully" })
  async submitListing(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Req() req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`🔄 SUBMIT_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`);
    return this.listingService.submitListing(id, user.sub);
  }

  @Delete(":id")
  @UseGuards(AuthGuard("jwt"))
  @ApiBearerAuth("access-token")
  @ApiOperation({ summary: "Delete listing", description: "Permanently deletes the listing. Only the owner can delete." })
  @ApiParam({ name: "id", format: "uuid" })
  @ApiResponse({ status: 200, description: "Listing deleted successfully" })
  async deleteListing(@Param("id", ParseUUIDPipe) id: string, @CurrentUser() user: JwtPayload, @Req() req: any) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`🗑️ DELETE_LISTING | User: ${user.sub} | Listing ID: ${id} | IP: ${ip}`);
    return this.listingService.deleteListing(id, user.sub);
  }
}