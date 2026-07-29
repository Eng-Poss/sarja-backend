import {Controller,UseGuards,Get,Patch,Query,Body,Param,ParseUUIDPipe,Logger,Req,Delete} from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { Roles } from "src/auth/decorators/roles.decorator";
import { ListingService } from "./listing.service";
import {ListingStatus,UserRole,} from "@prisma/client";
import { GetAdminListingsDto } from "./dto/get-admin-listing.dto";
import { CurrentUser } from "src/auth/decorators/current-user.decorator";
import type { JwtPayload } from "src/auth/types/jwt-payload.type";
import {ApiBearerAuth,ApiOperation,ApiTags,ApiParam,ApiQuery,ApiResponse,} from "@nestjs/swagger";
import { UpdateListingDto } from "./dto/update-listing.dto";



@ApiTags("Admin - Listings")
@ApiBearerAuth("access-token")
@Controller("admin/listings")
@UseGuards(AuthGuard("jwt"))
@Roles(UserRole.admin)

@ApiResponse({
    status:401,
    description:"Unauthorized",
    schema:{
        example:{
            error:{
                code:"UNAUTHORIZED",
                message:"Authentication required",
                statusCode:401
            }
        }
    }
})

@ApiResponse({
    status:403,
    description:"Forbidden",
    schema:{
        example:{
            error:{
                code:"FORBIDDEN",
                message:"You do not have permission to perform this action",
                statusCode:403
            }
        }
    }
})

export class AdminListingController {
    private readonly logger = new Logger(AdminListingController.name);
constructor(
    private readonly listingService: ListingService,
){}
// =====================================================
// GET ALL LISTINGS
// =====================================================


@Get()
@ApiOperation({
    summary:"Get all listings for admin",
    description:
        "Returns all listings with filters for administration purposes."
})
@ApiQuery({
    name:"status",
    required:false,
    enum:ListingStatus,
    description:"Filter listings by listing status"
})
@ApiQuery({
    name:"isFeatured",
    required:false,
    type:Boolean,
    description:"Filter featured listings"
})
@ApiQuery({
    name:"isReserved",
    required:false,
    type:Boolean,
    description:"Filter reserved listings"
})
@ApiQuery({
    name:"search",
    required:false,
    type:String,
    description:"Search listings by title or description"
})
@ApiResponse({
    status:200,
    description:"Listings fetched successfully",
    schema:{
        example:{
            message:"Listings fetched successfully",
            data:{
                listings:[
                    {
                        id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                        title:"Apartment for sale",
                        description:"Nice apartment",
                        price:"50000",
                        listingType:"buy",
                        status:"pending",
                        isFeatured:false,
                        isReserved:false,
                        thumbnail: "https://example.com/image.jpg",
                        user:{
                            id:"user-uuid",
                            firstName:"Ahmad",
                            lastName:"Ali",
                            phone:"0999999999"
                        },
                        category:{
                            id:"c3acb59f-edcb-4473-b2e0-bd7de49bb4be",
                            name:"Apartment",
                            type: "real_estate"
                        },
                        createdAt:"2026-07-27T10:00:00.000Z"
                    }
                ]
            }
        }
    }
})
@ApiResponse({
    status:400,
    description:"Invalid query parameters",
    schema:{
        example:{
            error:{
                code:"VALIDATION_ERROR",
                message:"Invalid filter parameters",
                statusCode:400
            }
        }
    }
})
getAllListings(
    @Query() query:GetAdminListingsDto,
){
    return this.listingService.getAdminListings(query);
}
// =====================================================
// GET REAL ESTATE LISTINGS FOR ADMIN
// =====================================================

@Get('real-estate')
@ApiOperation({
  summary: 'Get real estate listings for admin',
})
@ApiQuery({
  name: 'status',
  required: false,
  enum: ListingStatus,
  description: 'Filter listings by status',
})
@ApiQuery({
  name: 'search',
  required: false,
  type: String,
  description: 'Search by listing title or description',
})
@ApiResponse({
  status: 200,
  description: 'Real estate listings fetched successfully',
  schema: {
    example: {
      message: 'Real estate listings fetched successfully',
      data: {
        listings: [
          {
            id: '850a3681-9c21-4f05-a097-1b7cd9c21299',
            title: 'Apartment for sale',
            listingType: 'buy',
            status: 'pending',
            thumbnail: 'https://example.com/image.jpg',
            category: {
              id: 'c3acb59f-edcb-4473-b2e0-bd7de49bb4be',
              name: 'Apartment',
              type: 'real_estate',
            },
          },
        ],
      },
    },
  },
})
@ApiResponse({
  status: 400,
  description: 'Invalid query parameters',
  schema: {
    example: {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid filter parameters',
        statusCode: 400,
      },
    },
  },
})
getAdminRealEstateListings(@Query() query: GetAdminListingsDto) {
  return this.listingService.getAdminListingsByType(
    'real_estate',
    query,
  );
}

// =====================================================
// GET CAR LISTINGS FOR ADMIN
// =====================================================

@Get('cars')
@ApiOperation({
  summary: 'Get car listings for admin',
})
@ApiQuery({
  name: 'status',
  required: false,
  enum: ListingStatus,
  description: 'Filter listings by status',
})
@ApiQuery({
  name: 'search',
  required: false,
  type: String,
  description: 'Search by listing title or description',
})
@ApiResponse({
  status: 200,
  description: 'Car listings fetched successfully',
  schema: {
    example: {
      message: 'Car listings fetched successfully',
      data: {
        listings: [
          {
            id: 'a4318a57-341f-45e1-8c98-12941bb54ae7',
            title: '2019 Toyota Corolla',
            listingType: 'buy',
            status: 'pending',
            thumbnail: 'https://example.com/car.jpg',
            category: {
              id: 'ed281bae-9f7c-4f25-8ff7-10ed8b79fcb0',
              name: 'Toyota',
              type: 'car',
            },
          },
        ],
      },
    },
  },
})
@ApiResponse({
  status: 400,
  description: 'Invalid query parameters',
  schema: {
    example: {
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid filter parameters',
        statusCode: 400,
      },
    },
  },
})
getAdminCarListings(@Query() query: GetAdminListingsDto) {
  return this.listingService.getAdminListingsByType(
    'car',
    query,
  );
}



// =====================================================
// APPROVE LISTING
// =====================================================


@Patch(":id/approve")

@ApiOperation({
    summary:"Approve listing",
    description:
        "Approve a pending listing and make it publicly available."
})

@ApiParam({
    name:"id",
    format:"uuid",
    description:"Listing UUID"
})

@ApiResponse({
    status:200,
    description:"Listing approved successfully",
    schema:{
        example:{
            message:"Listing approved successfully",
            data:{
                listing:{
                    id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                    status:"approved"
                }
            }
        }
    }
})

@ApiResponse({
    status:400,
    description:"Invalid listing status",
    schema:{
        example:{
            error:{
                code:"INVALID_LISTING_STATUS",
                message:"Listing cannot be approved from current status",
                statusCode:400
            }
        }
    }
})

@ApiResponse({
    status:404,
    description:"Listing not found",
    schema:{
        example:{
            error:{
                code:"LISTING_NOT_FOUND",
                message:"The requested listing does not exist",
                statusCode:404
            }
        }
    }
})

approveListing(
    @Param("id",ParseUUIDPipe) id:string,

    @CurrentUser() admin:JwtPayload,
    @Req() req: any
){

    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`APPROVE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
    
    return this.listingService.approveListing(id, admin.sub);

}
// =====================================================
// REJECT LISTING
// =====================================================


@Patch(":id/reject")

@ApiOperation({
    summary:"Reject listing",
    description:
        "Reject a pending listing. The listing will no longer be visible publicly."
})

@ApiParam({
    name:"id",
    format:"uuid",
    description:"Listing UUID"
})

@ApiResponse({
    status:200,
    description:"Listing rejected successfully",
    schema:{
        example:{
            message:"Listing rejected successfully",
            data:{
                listing:{
                    id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                    status:"rejected"
                }
            }
        }
    }
})

@ApiResponse({
    status:400,
    description:"Invalid listing status",
    schema:{
        example:{
            error:{
                code:"INVALID_LISTING_STATUS",
                message:"Listing cannot be rejected from current status",
                statusCode:400
            }
        }
    }
})

@ApiResponse({
    status:404,
    description:"Listing not found",
    schema:{
        example:{
            error:{
                code:"LISTING_NOT_FOUND",
                message:"The requested listing does not exist",
                statusCode:404
            }
        }
    }
})

rejectListing(
    @Param("id",ParseUUIDPipe) id:string,
    @Req() req: any
){

    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`REJECT | Listing: ${id} | IP: ${ip}`);
    
    return this.listingService.rejectListing(id);

}



// =====================================================
// ARCHIVE LISTING
// =====================================================


@Patch(":id/archive")

@ApiOperation({
    summary:"Archive listing",
    description:
        "Archive an approved listing. Archived listings are removed from public results."
})

@ApiParam({
    name:"id",
    format:"uuid",
    description:"Listing UUID"
})

@ApiResponse({
    status:200,
    description:"Listing archived successfully",
    schema:{
        example:{
            message:"Listing archived successfully",
            data:{
                listing:{
                    id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                    status:"archived"
                }
            }
        }
    }
})

@ApiResponse({
    status:400,
    description:"Invalid listing status",
    schema:{
        example:{
            error:{
                code:"INVALID_LISTING_STATUS",
                message:"Listing cannot be archived from current status",
                statusCode:400
            }
        }
    }
})

@ApiResponse({
    status:404,
    description:"Listing not found",
    schema:{
        example:{
            error:{
                code:"LISTING_NOT_FOUND",
                message:"The requested listing does not exist",
                statusCode:404
            }
        }
    }
})

archiveListing(
    @Param("id",ParseUUIDPipe) id:string,
    @Req() req: any
){

    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`ARCHIVE | Listing: ${id} | IP: ${ip}`);
    
    return this.listingService.archiveListing(id);

}
// =====================================================
// TOGGLE FEATURED LISTING
// =====================================================


@Patch(":id/featured")

@ApiOperation({
    summary:"Toggle featured listing",
    description:
        "Enable or disable featured status for a listing."
})

@ApiParam({
    name:"id",
    format:"uuid",
    description:"Listing UUID"
})


@ApiResponse({
    status:200,
    description:"Feature status updated successfully",
    schema:{
        example:{
            message:"Feature status updated successfully",
            data:{
                listing:{
                    id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                    isFeatured:true
                }
            }
        }
    }
})


@ApiResponse({
    status:404,
    description:"Listing not found",
    schema:{
        example:{
            error:{
                code:"LISTING_NOT_FOUND",
                message:"The requested listing does not exist",
                statusCode:404
            }
        }
    }
})


featureListing(
    @Param("id",ParseUUIDPipe) id:string,
    @Req() req: any
){

    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`FEATURE | Listing: ${id} | IP: ${ip}`);
    
    return this.listingService.featureListing(id);

}



// =====================================================
// TOGGLE RESERVED LISTING
// =====================================================


@Patch(":id/reserved")

@ApiOperation({
    summary:"Toggle reserved listing",
    description:
        "Mark a listing as reserved or available."
})


@ApiParam({
    name:"id",
    format:"uuid",
    description:"Listing UUID"
})


@ApiResponse({
    status:200,
    description:"Reservation status updated successfully",
    schema:{
        example:{
            message:"Reservation status updated successfully",
            data:{
                listing:{
                    id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                    isReserved:true
                }
            }
        }
    }
})


@ApiResponse({
    status:400,
    description:"Invalid listing operation",
    schema:{
        example:{
            error:{
                code:"INVALID_LISTING_OPERATION",
                message:"Cannot update reservation status for this listing",
                statusCode:400
            }
        }
    }
})


@ApiResponse({
    status:404,
    description:"Listing not found",
    schema:{
        example:{
            error:{
                code:"LISTING_NOT_FOUND",
                message:"The requested listing does not exist",
                statusCode:404
            }
        }
    }
})


reserveListing(
    @Param("id",ParseUUIDPipe) id:string,
    @Req() req: any
){

    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`RESERVE |  Listing: ${id} | IP: ${ip}`);
    
    return this.listingService.reserveListing(id);

}

@Patch(":id")
adminUpdateListing(
    @Param("id", ParseUUIDPipe) id: string,
    @CurrentUser() admin: JwtPayload,
    @Body() dto: UpdateListingDto,
    @Req() req: any
) {
    const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
    this.logger.warn(`✏️ ADMIN_UPDATE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
    
    return this.listingService.adminUpdateListing(id, admin.sub, dto);
}
    // =====================================================
    // RESTORE ARCHIVED LISTING
    // =====================================================
    @Patch(":id/restore")
    @ApiOperation({
        summary: "Restore archived listing",
        description: "Restores an archived listing back to 'approved' status so it becomes publicly visible again."
    })
    @ApiParam({
        name: "id",
        format: "uuid",
        description: "Listing UUID"
    })
    @ApiResponse({
        status: 200,
        description: "Listing restored successfully",
        schema: {
            example: {
                message: "Listing restored successfully",
                data: {
                    listing: {
                        id: "850a3681-9c21-4f05-a097-1b7cd9c21299",
                        status: "approved"
                    }
                }
            }
        }
    })
    @ApiResponse({
        status: 400,
        description: "Invalid listing status",
        schema: {
            example: {
                error: {
                    code: "INVALID_LISTING_STATUS",
                    message: "Only archived listings can be restored",
                    statusCode: 400
                }
            }
        }
    })
    restoreListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
        this.logger.warn(`RESTORE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        
        return this.listingService.restoreListing(id);
    }

    // =====================================================
    // ADMIN DELETE LISTING (Permanent)
    // =====================================================
    @Delete(":id")
    @ApiOperation({
        summary: "Admin permanently delete listing",
        description: "Permanently deletes the listing, its details, and images. Admin only."
    })
    @ApiParam({
        name: "id",
        format: "uuid",
        description: "Listing UUID"
    })
    @ApiResponse({
        status: 200,
        description: "Listing deleted successfully",
        schema: {
            example: {
                message: "Listing deleted successfully"
            }
        }
    })
    adminDeleteListing(
        @Param("id", ParseUUIDPipe) id: string,
        @CurrentUser() admin: JwtPayload,
        @Req() req: any
    ) {
        const ip = (req.headers['x-forwarded-for'] || req.socket.remoteAddress) as string;
        this.logger.warn(`ADMIN_DELETE | Admin: ${admin.sub} | Listing: ${id} | IP: ${ip}`);
        
        return this.listingService.adminDeleteListing(id);
    }

}