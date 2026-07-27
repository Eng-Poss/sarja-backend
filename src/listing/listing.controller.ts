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
import type { JwtPayload } from "src/auth/types/jwt-payload.type";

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
} from "@nestjs/swagger";

import { ErrorResponseDto } from "src/common/dto/error-response.dto";



@ApiTags("Listings")
@ApiBearerAuth("access-token")
@Controller("listings")
@UseGuards(AuthGuard("jwt"))
export class ListingController {


    constructor(
        private readonly listingService: ListingService,
    ){}



    // =====================================================
    // CREATE LISTING
    // =====================================================


    @Post()

    @ApiOperation({
        summary: "Create listing",
        description:
            "Create a new real estate or car listing. New listings are created with pending status and require admin approval.",
    })


    @ApiBody({
        type: CreateListingDto,
    })


    @ApiResponse({
        status: 201,
        description: "Listing created successfully",
        schema:{
            example:{
                message:"Listing created successfully",
                data:{
                    listing:{
                        id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
                        title:"Apartment for sale",
                        description:"Nice apartment",
                        price:"50000",
                        listingType:"buy",
                        status:"pending",
                        categoryId:"d1018be3-4855-4c84-a86b-72e90e5f5b4c",
                        createdAt:"2026-07-27T10:00:00.000Z"
                    }
                }
            }
        }
    })


    @ApiResponse({
        status:400,
        description:"Invalid listing data",
        type:ErrorResponseDto,
    })


    @ApiResponse({
        status:404,
        description:"Category not found",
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





    // =====================================================
    // GET PUBLIC LISTINGS
    // =====================================================



    @Get()


    @ApiOperation({
        summary:"Get public listings",
        description:
            "Returns approved listings only. Supports filtering by category, price, listing type and other available filters.",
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

                            title:"Modern Villa",

                            description:"Luxury villa",

                            price:"120000",

                            listingType:"buy",

                            status:"approved",


                            category:{
                                id:"80633e99-ab79-4625-88b6-e7fefc2982bc",
                                name:"Villa"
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


        return this.listingService.getAllListings(
            query
        );


    }

        // =====================================================
    // GET MY LISTINGS
    // =====================================================


    @Get("mine")


    @ApiOperation({
        summary:"Get my listings",
        description:
            "Returns all listings created by the authenticated user including pending, approved, rejected and archived listings.",
    })



    @ApiResponse({
        status:200,
        description:"User listings fetched successfully",
        schema:{
            example:{
                message:"User listings fetched successfully",
                data:{
                    listings:[
                        {
                            id:"850a3681-9c21-4f05-a097-1b7cd9c21299",

                            title:"Apartment for sale",

                            price:"50000",

                            listingType:"buy",

                            status:"pending",

                            isFeatured:false,

                            isReserved:false,

                            reviewCount:0,

                            createdAt:"2026-07-27T10:00:00.000Z"
                        }
                    ]
                }
            }
        }
    })


    getMyListings(
        @CurrentUser() user:JwtPayload,
    ){


        return this.listingService.getMyListings(
            user.sub
        );


    }





    // =====================================================
    // GET LISTING BY ID
    // =====================================================


    @Get(":id")


    @ApiOperation({
        summary:"Get listing by ID",
        description:
            "Returns complete listing details including category, images and car or real estate details.",
    })



    @ApiParam({
        name:"id",
        format:"uuid",
        description:"Listing UUID",
    })



    @ApiResponse({
        status:200,
        description:"Listing fetched successfully",
        schema:{
            example:{
                message:"Listing fetched successfully",

                data:{
                    listing:{


                        id:"850a3681-9c21-4f05-a097-1b7cd9c21299",


                        title:"Apartment for sale",


                        description:"Nice apartment in city center",


                        price:"50000",


                        listingType:"buy",


                        status:"approved",



                        category:{
                            id:"c3acb59f-edcb-4473-b2e0-bd7de49bb4be",
                            name:"Apartment"
                        },



                        images:[
                            {
                                id:"image-uuid",

                                imageUrl:"/uploads/apartment.jpg",

                                orderIndex:0
                            }
                        ],



                        realEstateDetail:{


                            areaResidential:120,


                            rooms:3,


                            floors:2,


                            region:"As-Suwayda",


                            village:"City Center",


                            street:"Main Street",


                            ownership:{
                                id:"fdfac0e4-6472-4774-ab7f-7ff85511ea8a",

                                name:"owned"
                            }

                        },


                        createdAt:"2026-07-27T10:00:00.000Z",


                        updatedAt:"2026-07-27T10:00:00.000Z"

                    }
                }
            }
        }
    })




    @ApiResponse({
        status:404,
        description:"Listing not found",
        type:ErrorResponseDto,
    })




    getListingById(
        @Param("id",ParseUUIDPipe) id:string,
    ){


        return this.listingService.getListingById(
            id
        );


    }

        // =====================================================
    // UPDATE LISTING
    // =====================================================


    @Patch(":id")


    @ApiOperation({
        summary:"Update listing",
        description:
            "Updates an existing listing. Any update sends the listing back to pending status for admin review.",
    })



    @ApiParam({
        name:"id",
        format:"uuid",
        description:"Listing UUID",
    })



    @ApiResponse({
        status:200,
        description:
            "Listing updated successfully and submitted for review",
        schema:{
            example:{
                message:
                    "Listing updated successfully and submitted for review",

                data:{
                    listing:{


                        id:"850a3681-9c21-4f05-a097-1b7cd9c21299",


                        title:"Updated apartment",


                        price:"60000",


                        listingType:"buy",


                        status:"pending",


                        updatedAt:
                            "2026-07-27T10:00:00.000Z"

                    }
                }
            }
        }
    })



    @ApiResponse({
        status:400,
        description:"Invalid update data",
        type:ErrorResponseDto,
    })



    @ApiResponse({
        status:404,
        description:"Listing not found",
        type:ErrorResponseDto,
    })



    updateListing(
        @Param("id",ParseUUIDPipe) id:string,

        @CurrentUser() user:JwtPayload,

        @Body() dto:UpdateListingDto,
    ){


        return this.listingService.updateListing(
            id,
            user.sub,
            dto,
        );


    }





    // =====================================================
    // SUBMIT REJECTED LISTING
    // =====================================================



    @Patch(":id/submit")



    @ApiOperation({
        summary:"Submit rejected listing again",
        description:
            "Allows the owner to resubmit a rejected listing after making corrections.",
    })



    @ApiParam({
        name:"id",
        format:"uuid",
        description:"Listing UUID",
    })



    @ApiResponse({
        status:200,
        description:"Listing submitted successfully",
        schema:{
            example:{
                message:"Listing submitted successfully",

                data:{
                    listing:{


                        id:"850a3681-9c21-4f05-a097-1b7cd9c21299",


                        status:"pending"

                    }
                }
            }
        }
    })



    @ApiResponse({
        status:400,
        description:
            "Cannot submit listing with current status",
        type:ErrorResponseDto,
    })



    submitListing(
        @Param("id",ParseUUIDPipe) id:string,

        @CurrentUser() user:JwtPayload,
    ){


        return this.listingService.submitListing(
            id,
            user.sub,
        );


    }





    // =====================================================
    // DELETE LISTING
    // =====================================================



    @Delete(":id")



    @ApiOperation({
        summary:"Delete listing",
        description:
            "Permanently deletes listing and its related images and details.",
    })



    @ApiParam({
        name:"id",
        format:"uuid",
        description:"Listing UUID",
    })



    @ApiResponse({
        status:200,
        description:"Listing deleted successfully",
        schema:{
            example:{
                message:"Listing deleted successfully",

                data:null
            }
        }
    })



    @ApiResponse({
        status:404,
        description:"Listing not found",
        type:ErrorResponseDto,
    })



    deleteListing(
        @Param("id",ParseUUIDPipe) id:string,

        @CurrentUser() user:JwtPayload,
    ){


        return this.listingService.deleteListing(
            id,
            user.sub,
        );


    }

}
