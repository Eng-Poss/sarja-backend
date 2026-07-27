import { Controller, UseGuards, Post, Get, Patch, Delete, Body, Query, Param, ParseUUIDPipe } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Roles } from "src/auth/decorators/roles.decorator";
import { ListingService } from "./listing.service";
import { ListingStatus, UserRole } from "@prisma/client";
import { GetAdminListingsDto } from "./dto/get-admin-listing.dto";
import { CurrentUser } from "src/auth/decorators/current-user.decorator";
import type { JwtPayload } from "src/auth/types/jwt-payload.type";
import {
    ApiBearerAuth,
    ApiOperation,
    ApiTags,
    ApiParam,
    ApiQuery,
    ApiResponse,
} from '@nestjs/swagger';
import { ErrorResponseDto } from "src/common/dto/error-response.dto";

@ApiTags('Admin - Listings')
@ApiBearerAuth('access-token')
@Controller('admin/listings')
@UseGuards(AuthGuard('jwt'))
@Roles(UserRole.admin)
export class AdminListingController {
constructor(
    private readonly listingService: ListingService,) {}



@ApiQuery({
        name: 'status',
        required: false,
        enum: ListingStatus,
        description: 'Filter by listing status',
    })
@ApiQuery({
        name: 'isFeatured',
        required: false,
        type: Boolean,
        description: 'Filter featured listings',
    })
@ApiQuery({
        name: 'isReserved',
        required: false,
        type: Boolean,
        description: 'Filter reserved listings',
    })
@ApiQuery({
        name: 'search',
        required: false,
        type: String,
        description: 'Search in title or description',
    })
@ApiOperation({
        summary:'Get all listings for admin',
        description:'Returns listings with filters for administration.',
    })
@ApiResponse({
        status:200,
        description:'Listings fetched successfully',
    })
@Get()

getAllListings(
    @Query() query: GetAdminListingsDto) {
    return this.listingService.getAdminListings(query);
}



@ApiOperation({
    summary: 'Approve listing',
    description: 'Approve a pending listing.',
})
@ApiParam({
    name: 'id',
    description: 'Listing ID',
    format: 'uuid',
})
@ApiResponse({
    status:200,
    description:'Listing approved successfully',
})
@ApiResponse({
    status:400,
    description:'Invalid listing status',
    type:ErrorResponseDto,
})
@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})
@Patch(':id/approve')
approveListing(
    @Param('id', ParseUUIDPipe) id: string,
    @CurrentUser() admin: JwtPayload,
) {
return this.listingService.approveListing(id,admin.sub);
}

@ApiOperation({
    summary: 'Reject listing',
    description: 'Reject a pending listing.',
})
@ApiParam({
    name: 'id',
    description: 'Listing ID',
    format: 'uuid',
})
@ApiResponse({
    status:200,
    description:'Listing rejected successfully',
})
@ApiResponse({
    status:400,
    description:'Invalid listing status',
    type:ErrorResponseDto,
})
@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})
@Patch(':id/reject')
rejectListing(
    @Param('id', ParseUUIDPipe) id: string,
) {
    return this.listingService.rejectListing(id);
}
@ApiOperation({
    summary: 'Archive listing',
    description: 'Archive an approved listing.',
})
@ApiParam({
    name: 'id',
    description: 'Listing ID',
    format: 'uuid',
})
@ApiResponse({
    status:200,
    description:'Listing archived successfully',
})
@ApiResponse({
    status:400,
    description:'Only approved listings can be archived',
    type:ErrorResponseDto,
})
@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})
@Patch(':id/archive')
archiveListing(
    @Param('id', ParseUUIDPipe) id: string,) {
    return this.listingService.archiveListing(id);
}

@ApiOperation({
    summary: 'Toggle featured listing',
    description: 'Enable or disable featured status.',
})
@ApiParam({
    name: 'id',
    description: 'Listing ID',
    format: 'uuid',
})
@ApiResponse({
    status:200,
    description:'Feature status updated successfully',
})
@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})
@Patch(':id/featured')
featureListing(
    @Param('id', ParseUUIDPipe) id: string,) {
    return this.listingService.featureListing(id);
}

@ApiOperation({
    summary: 'Toggle reserved listing',
    description: 'Mark listing as reserved or available.',
})
@ApiParam({
    name: 'id',
    description: 'Listing ID',
    format: 'uuid',
})
@ApiResponse({
    status:200,
    description:'Reservation status updated successfully',
})
@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})
@Patch(':id/reserved')
reserveListing(
    @Param('id', ParseUUIDPipe) id: string,) {
    return this.listingService.reserveListing(id);
}
}