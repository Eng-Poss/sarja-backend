import {
    Controller,
    UseGuards,
    Get,
    Patch,
    Query,
    Param,
    ParseUUIDPipe,
} from "@nestjs/common";

import { AuthGuard } from "@nestjs/passport";

import { Roles } from "src/auth/decorators/roles.decorator";

import { ListingService } from "./listing.service";

import {
    ListingStatus,
    UserRole,
} from "@prisma/client";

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
} from "@nestjs/swagger";


import { ErrorResponseDto } from "src/common/dto/error-response.dto";



@ApiTags('Admin - Listings')
@ApiBearerAuth('access-token')

@Controller('admin/listings')

@UseGuards(AuthGuard('jwt'))

@Roles(UserRole.admin)

@ApiResponse({
    status:401,
    description:'Unauthorized',
    type:ErrorResponseDto,
})

@ApiResponse({
    status:403,
    description:'Forbidden',
    type:ErrorResponseDto,
})

export class AdminListingController {


constructor(
    private readonly listingService: ListingService,
){}



// =========================
// GET ALL LISTINGS
// =========================


@Get()


@ApiOperation({
    summary:'Get all listings for admin',
    description:'Returns listings with filters for administration.',
})


@ApiQuery({
    name:'status',
    required:false,
    enum:ListingStatus,
})


@ApiQuery({
    name:'isFeatured',
    required:false,
    type:Boolean,
})


@ApiQuery({
    name:'isReserved',
    required:false,
    type:Boolean,
})


@ApiQuery({
    name:'search',
    required:false,
    type:String,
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

                        description:"Nice apartment",

                        price:50000,

                        status:"pending",

                        isFeatured:false,

                        isReserved:false,


                        user:{
                            id:"user-uuid",
                            firstName:"Ahmad",
                            lastName:"Ali",
                            phone:"0999999999"
                        },


                        category:{
                            id:"category-uuid",
                            name:"Apartment"
                        },


                        createdAt:"2026-07-27T10:00:00.000Z"
                    }
                ]
            }
        }
    }
})


getAllListings(
    @Query() query:GetAdminListingsDto
){

    return this.listingService.getAdminListings(query);

}






// =========================
// APPROVE
// =========================


@Patch(':id/approve')


@ApiOperation({
    summary:'Approve listing',
    description:'Approve a pending listing.',
})


@ApiParam({
    name:'id',
    format:'uuid'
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
    type:ErrorResponseDto,
})


@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})


approveListing(

    @Param('id',ParseUUIDPipe) id:string,

    @CurrentUser() admin:JwtPayload,

){

    return this.listingService.approveListing(
        id,
        admin.sub
    );

}






// =========================
// REJECT
// =========================


@Patch(':id/reject')


@ApiOperation({
    summary:'Reject listing',
    description:'Reject a pending listing.',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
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


rejectListing(

    @Param('id',ParseUUIDPipe) id:string,

){

    return this.listingService.rejectListing(id);

}






// =========================
// ARCHIVE
// =========================


@Patch(':id/archive')


@ApiOperation({
    summary:'Archive listing',
    description:'Archive an approved listing.',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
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


archiveListing(

    @Param('id',ParseUUIDPipe) id:string,

){

    return this.listingService.archiveListing(id);

}






// =========================
// FEATURED
// =========================


@Patch(':id/featured')


@ApiOperation({
    summary:'Toggle featured listing',
    description:'Enable or disable featured status.',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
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


@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})


featureListing(

    @Param('id',ParseUUIDPipe) id:string,

){

    return this.listingService.featureListing(id);

}






// =========================
// RESERVED
// =========================


@Patch(':id/reserved')


@ApiOperation({
    summary:'Toggle reserved listing',
    description:'Mark listing as reserved or available.',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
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


reserveListing(

    @Param('id',ParseUUIDPipe) id:string,

){

    return this.listingService.reserveListing(id);

}


}