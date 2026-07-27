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
        schema:{
            example:{
                message:"Listings fetched successfully",
                data:{
                    listings:[
                        {
                            id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                            title:"Apartment for sale",
                            status:"pending",
                            price:50000
                        }
                    ]
                }
            }
        }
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
    schema:{
        example:{
            message:"Listing approved successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    status:"approved"
                }
            }
        }
    }
})
@ApiResponse({
    status:400,
    description:'Invalid listing status',
    schema:{
        example:{
            code:"INVALID_LISTING_STATUS",
            message:"Only pending listings can be approved",
            statusCode:400
        }
    }
})

@ApiResponse({
    status:404,
    description:'Listing not found',
    schema:{
        example:{
            code:"LISTING_NOT_FOUND",
            message:"Listing not found",
            statusCode:404
        }
    }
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
})@ApiResponse({
    status:200,
    description:'Listing rejected successfully',
    schema:{
        example:{
            message:"Listing rejected successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    status:"rejected"
                }
            }
        }
    }
})@ApiResponse({
    status:400,
    description:'Invalid listing status',
    schema:{
        example:{
            code:"INVALID_LISTING_STATUS",
            message:"Only pending listings can be rejected",
            statusCode:400
        }
    }
})

@ApiResponse({
    status:404,
    description:'Listing not found',
    schema:{
        example:{
            code:"LISTING_NOT_FOUND",
            message:"Listing not found",
            statusCode:404
        }
    }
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
})@ApiResponse({
    status:200,
    description:'Listing archived successfully',
    schema:{
        example:{
            message:"Listing archived successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    status:"archived"
                }
            }
        }
    }
})@ApiResponse({
    status:400,
    description:'Invalid listing status',
    schema:{
        example:{
            code:"INVALID_LISTING_STATUS",
            message:"Only pending listings can be rejected",
            statusCode:400
        }
    }
})

@ApiResponse({
    status:404,
    description:'Listing not found',
    schema:{
        example:{
            code:"LISTING_NOT_FOUND",
            message:"Listing not found",
            statusCode:404
        }
    }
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
})@ApiResponse({
    status:200,
    description:'Feature status updated successfully',
    schema:{
        example:{
            message:"Feature status updated successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    isFeatured:true
                }
            }
        }
    }
})@ApiResponse({
    status:200,
    description:'Feature status updated successfully',
    schema:{
        example:{
            message:"Feature status updated successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    isFeatured:true
                }
            }
        }
    }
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
})@ApiResponse({
    status:200,
    description:'Reservation status updated successfully',
    schema:{
        example:{
            message:"Reservation status updated successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    isReserved:true
                }
            }
        }
    }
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