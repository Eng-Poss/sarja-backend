import {
    Controller,
    UseGuards,
    Get,
    Patch,
    Delete,
    Query,
    Body,
    Param,
    ParseUUIDPipe,
    Logger,
    Req,
} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Roles } from "src/auth/decorators/roles.decorator";
import { ListingService } from "./listing.service";
import { ListingStatus, MechanicalCondition, RegistrationType, Transmission, UserRole } from "@prisma/client";
import { GetAdminListingsDto } from "./dto/get-admin-listing.dto";
import { CurrentUser } from "src/auth/decorators/current-user.decorator";
import type { JwtPayload } from "src/auth/types/jwt-payload.type";
import { UpdateListingDto } from "./dto/update-listing.dto";
import {
    ApiBearerAuth,
    ApiOperation,
    ApiTags,
    ApiParam,
    ApiQuery,
    ApiResponse,
} from "@nestjs/swagger";
import { GetAdminCarListingsDto } from "./dto/get-admin-car.dto";
import { GetAdminRealEstateListingsDto } from "./dto/get-admin-real-estate.dto";

@ApiTags("Admin - Listings")
@ApiBearerAuth("access-token")
@Controller("admin/listings")
@UseGuards(AuthGuard("jwt"))
@Roles(UserRole.admin)
export class AdminListingController {
    private readonly logger = new Logger(AdminListingController.name);

    constructor(
        private readonly listingService: ListingService) {}

    // =====================================================
    // 1. GET ALL LISTINGS
    // =====================================================
    @Get()
    @ApiOperation({
        summary: "Get all listings for admin",
        description: "Returns all listings with filters for administration purposes.",
    })
    @ApiQuery({ name: "status", required: false, enum: ListingStatus, description: "Filter by status" })
    @ApiQuery({ name: "isFeatured", required: false, type: Boolean, description: "Filter featured listings" })
    @ApiQuery({ name: "isReserved", required: false, type: Boolean, description: "Filter reserved listings" })
    @ApiQuery({ name: "search", required: false, type: String, description: "Search by title or description" })
    @ApiResponse({
        status: 200,
        description: "Listings fetched successfully",
        schema: {
            example: {
                message: "Listings fetched successfully",
                data: {
                    listings: [
                        {
                            id: "850a3681-9c21-4f05-a097-1b7cd9c21299",
                            title: "Apartment for sale",
                            status: "pending",
                            thumbnail: "https://example.com/image.jpg",
                            user: { id: "user-uuid", firstName: "Ahmad", lastName: "Ali", phone: "0999999999" },
                            category: { id: "cat-uuid", name: "Apartment", type: "real_estate" },
                        },
                    ],
                },
            },
        },
    })
    getAllListings(@Query() query: GetAdminListingsDto) {
        return this.listingService.getAdminListings(query);
    }


    // =====================================================
    // 2. GET REAL ESTATE LISTINGS FOR ADMIN
    // =====================================================
    @Get("real-estate")
    @ApiOperation({ summary: "Get real estate listings for admin" })
    @ApiQuery({ name: "status", required: false, enum: ListingStatus })
    @ApiQuery({ name: "isFeatured", required: false, type: Boolean }) // 🔥 مهم للأدمن
    @ApiQuery({ name: "isReserved", required: false, type: Boolean }) // 🔥 مهم للأدمن
    @ApiQuery({ name: "search", required: false, type: String })
    @ApiQuery({ name: "region", required: false, type: String })
    @ApiQuery({ name: "village", required: false, type: String })
    @ApiQuery({ name: 'rooms', required: false, type: Number})
    @ApiQuery({ name: "minArea", required: false, type: Number })
    @ApiQuery({ name: "maxArea", required: false, type: Number })
    @ApiQuery({ name: "ownershipId", required: false, type: String })
    @ApiResponse({ status: 200, description: "Real estate listings fetched successfully" })
    getAdminRealEstateListings(@Query() query: GetAdminRealEstateListingsDto) {
        return this.listingService.getAdminListingsByType("real_estate", query as any);
    }

    // =====================================================
    // 3. GET CAR LISTINGS FOR ADMIN
    // =====================================================
    @Get("cars")
    @ApiOperation({ summary: "Get car listings for admin" })
    @ApiQuery({ name: "status", required: false, enum: ListingStatus })
    @ApiQuery({ name: "isFeatured", required: false, type: Boolean }) // 🔥 مهم للأدمن
    @ApiQuery({ name: "isReserved", required: false, type: Boolean }) // 🔥 مهم للأدمن
    @ApiQuery({ name: "search", required: false, type: String })
    @ApiQuery({ name: "company", required: false, type: String })
    @ApiQuery({ name: "model", required: false, type: String })
    @ApiQuery({ name: "minYear", required: false, type: Number })
    @ApiQuery({ name: "maxYear", required: false, type: Number })
    @ApiQuery({ name: "transmission", required: false, enum: Transmission }) // 🔥 استخدام Enum لقائمة منسدلة
    @ApiQuery({ name: "mechanicalCondition", required: false, enum: MechanicalCondition })
    @ApiQuery({ name: "registrationType", required: false, enum: RegistrationType })
    @ApiResponse({ status: 200, description: "Car listings fetched successfully" })
    getAdminCarListings(@Query() query: GetAdminCarListingsDto) {
        return this.listingService.getAdminListingsByType("car", query as any);
    }

    // =====================================================
    // 4. APPROVE LISTING
    // =====================================================
    @Patch(":id/approve")
    @ApiOperation({ summary: "Approve listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Listing approved successfully" })
    approveListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`APPROVE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.approveListing(id, admin.sub);
    }

    // =====================================================
    // 5. REJECT LISTING
    // =====================================================
    @Patch(":id/reject")
    @ApiOperation({ summary: "Reject listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Listing rejected successfully" })
    rejectListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`REJECT | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.rejectListing(id);
    }

    // =====================================================
    // 6. ARCHIVE LISTING (هذه كانت مفقودة!)
    // =====================================================
    @Patch(":id/archive")
    @ApiOperation({ summary: "Archive listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Listing archived successfully" })
    archiveListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`ARCHIVE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.archiveListing(id);
    }

    // =====================================================
    // 7. RESTORE ARCHIVED LISTING (هذه كانت مفقودة!)
    // =====================================================
    @Patch(":id/restore")
    @ApiOperation({ summary: "Restore archived listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Listing restored successfully" })
    restoreListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`RESTORE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.restoreListing(id);
    }

    // =====================================================
    // 8. TOGGLE FEATURED LISTING
    // =====================================================
    @Patch(":id/featured")
    @ApiOperation({ summary: "Toggle featured listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Feature status updated successfully" })
    featureListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`FEATURE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.featureListing(id);
    }
    // =====================================================
    // 10. ADMIN UPDATE LISTING
    // =====================================================
    @Patch(":id")
    @ApiOperation({ summary: "Admin update listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Listing updated successfully" })
    adminUpdateListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Body() dto: UpdateListingDto,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`ADMIN_UPDATE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.adminUpdateListing(id, admin.sub, dto);
    }

    // =====================================================
    // 11. ADMIN DELETE LISTING (Permanent)
    // =====================================================
    @Delete(":id")
    @ApiOperation({ summary: "Admin permanently delete listing" })
    @ApiParam({ name: "id", format: "uuid" })
    @ApiResponse({ status: 200, description: "Listing deleted successfully" })
    adminDeleteListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers["x-forwarded-for"] || req.socket.remoteAddress) as string;
        this.logger.warn(`ADMIN_DELETE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        return this.listingService.adminDeleteListing(id);
    }
}