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
  @ApiOperation({ summary: "Create new listing" })
  @ApiBody({ type: CreateListingDto })
  async createListing(@CurrentUser() user: JwtPayload, @Body() dto: CreateListingDto, @Req() req: any) {
    const result = await this.listingService.createListing(user.sub, dto);
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.log(`➕ CREATE_LISTING | User: ${user.sub} | Listing ID: ${result.data.listing.id} | IP: ${ip}`);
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