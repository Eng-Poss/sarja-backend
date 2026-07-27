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
} from "@nestjs/common";

import { AuthGuard } from "@nestjs/passport";
import { ListingService } from "./listing.service";

import { CurrentUser } from "src/auth/decorators/current-user.decorator";
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';

import { CreateListingDto } from "./dto/create-listing.dto";
import { GetListingsDto } from "./dto/get-listing.dto";
import { UpdateListingDto } from "./dto/update-listing.dto";

import {
    ApiBearerAuth,
    ApiBody,
    ApiOperation,
    ApiParam,
    ApiResponse,
    ApiTags,
} from '@nestjs/swagger';

import { ErrorResponseDto } from "src/common/dto/error-response.dto";


@ApiTags('Listings')
@ApiBearerAuth('access-token')
@Controller('listings')
@UseGuards(AuthGuard('jwt'))
export class ListingController {


constructor(
    private readonly listingService: ListingService,
){}



// =========================
// CREATE LISTING
// =========================


@Post()

@ApiOperation({
    summary:'Create listing',
    description:'Create a new car or real estate listing.',
})


@ApiBody({
    type:CreateListingDto,
})


@ApiResponse({
    status:201,
    description:'Listing created successfully',
    schema:{
        example:{
            message:"Listing created successfully",
            data:{
                listing:{
                    id:"6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab",
                    title:"Apartment for sale",
                    description:"Nice apartment in city center",
                    price:50000,
                    listingType:"buy",
                    status:"pending",
                    categoryId:"category-uuid",
                    createdAt:"2026-07-27T10:00:00.000Z"
                }
            }
        }
    }
})


@ApiResponse({
    status:400,
    description:'Invalid listing data',
    type:ErrorResponseDto,
})


@ApiResponse({
    status:404,
    description:'Category not found',
    type:ErrorResponseDto,
})


createListing(
    @CurrentUser() user:JwtPayload,
    @Body() dto:CreateListingDto,
){

    return this.listingService.createListing(
        user.sub,
        dto,
    );

}





// =========================
// GET PUBLIC LISTINGS
// =========================


@Get()


@ApiOperation({
    summary:'Get public listings',
    description:'Returns approved listings with optional filters.',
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
                        title:"Modern Villa",
                        description:"Luxury villa",
                        price:120000,
                        listingType:"buy",
                        status:"approved",

                        category:{
                            id:"category-uuid",
                            name:"Residential"
                        },

                        images:[
                            {
                                id:"image-uuid",
                                imageUrl:"/uploads/villa.jpg",
                                orderIndex:0
                            }
                        ],

                        createdAt:"2026-07-27T10:00:00.000Z"
                    }
                ]
            }
        }
    }
})


getAllListings(
    @Query() query:GetListingsDto,
){

    return this.listingService.getAllListings(query);

}





// =========================
// GET MY LISTINGS
// =========================


@Get('mine')


@ApiOperation({
    summary:'Get my listings',
})


@ApiResponse({
    status:200,
    description:'User listings fetched successfully',
    schema:{
        example:{
            message:"User listings fetched successfully",
            data:{
                listings:[
                    {
                        id:"uuid",
                        title:"Apartment",
                        price:50000,
                        status:"pending",
                        isFeatured:false,
                        isReserved:false
                    }
                ]
            }
        }
    }
})


getMyListings(
    @CurrentUser() user:JwtPayload
){

    return this.listingService.getMyListings(
        user.sub
    );

}





// =========================
// GET LISTING BY ID
// =========================


@Get(':id')


@ApiOperation({
    summary:'Get listing by ID',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
    status:200,
    description:'Listing fetched successfully',
    schema:{
        example:{
            message:"Listing fetched successfully",
            data:{
                listing:{
                    id:"uuid",

                    title:"Luxury Villa",

                    description:"Full villa description",

                    price:200000,

                    listingType:"buy",

                    status:"approved",


                    category:{
                        id:"uuid",
                        name:"Villa"
                    },


                    images:[
                        {
                            id:"uuid",
                            imageUrl:"/uploads/villa.jpg",
                            orderIndex:0
                        }
                    ],


                    realEstateDetail:{
                        bedrooms:3,
                        bathrooms:2,
                        area:250
                    }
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


getListingById(
    @Param('id',ParseUUIDPipe) id:string,
){

    return this.listingService.getListingById(id);

}





// =========================
// UPDATE LISTING
// =========================


@Patch(':id')


@ApiOperation({
    summary:'Update listing',
    description:'Updates listing and sends it again for admin review.',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
    status:200,
    description:'Listing updated successfully and submitted for review',
    schema:{
        example:{
            message:"Listing updated successfully and submitted for review",
            data:{
                listing:{
                    id:"uuid",
                    title:"Updated apartment",
                    price:60000,
                    status:"pending",
                    updatedAt:"2026-07-27T10:00:00.000Z"
                }
            }
        }
    }
})


@ApiResponse({
    status:400,
    description:'Invalid update data',
    type:ErrorResponseDto,
})


@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})


updateListing(
    @Param('id',ParseUUIDPipe) id:string,

    @CurrentUser() user:JwtPayload,

    @Body() dto:UpdateListingDto,
){

    return this.listingService.updateListing(
        id,
        user.sub,
        dto
    );

}





// =========================
// SUBMIT REJECTED LISTING
// =========================


@Patch(':id/submit')


@ApiOperation({
    summary:'Submit rejected listing again',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
    status:200,
    description:'Listing submitted successfully',
    schema:{
        example:{
            message:"Listing submitted successfully",
            data:{
                listing:{
                    id:"uuid",
                    status:"pending"
                }
            }
        }
    }
})


@ApiResponse({
    status:400,
    description:'Cannot submit listing',
    type:ErrorResponseDto,
})


submitListing(
    @Param('id',ParseUUIDPipe) id:string,

    @CurrentUser() user:JwtPayload,
){

    return this.listingService.submitListing(
        id,
        user.sub
    );

}





// =========================
// DELETE LISTING
// =========================


@Delete(':id')


@ApiOperation({
    summary:'Delete listing',
})


@ApiParam({
    name:'id',
    format:'uuid'
})


@ApiResponse({
    status:200,
    description:'Listing deleted successfully',
    schema:{
        example:{
            message:"Listing deleted successfully",
            data:null
        }
    }
})


@ApiResponse({
    status:404,
    description:'Listing not found',
    type:ErrorResponseDto,
})


deleteListing(
    @Param('id',ParseUUIDPipe) id:string,

    @CurrentUser() user:JwtPayload,
){

    return this.listingService.deleteListing(
        id,
        user.sub
    );

}


}