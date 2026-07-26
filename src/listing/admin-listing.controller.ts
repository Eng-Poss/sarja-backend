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
} from '@nestjs/swagger';

@ApiTags('Admin - Listings')
@ApiBearerAuth()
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
@Patch(':id/reserved')
reserveListing(
    @Param('id', ParseUUIDPipe) id: string,) {
    return this.listingService.reserveListing(id);
}
}