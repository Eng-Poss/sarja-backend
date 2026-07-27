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
    summary:"Create listing",
    description:
    "Create a new real estate or car listing. New listings require admin approval."
    })
    @ApiBody({
    type:CreateListingDto
    })
    @ApiResponse({
    status:201,
    description:"Listing created successfully",
    schema:{
    example:{
    message:"Listing created successfully",
    data:{
    listing:{
    id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
    title:"Apartment for sale",
    price:"50000",
    listingType:"buy",
    status:"pending",
    categoryId:"c3ac124f-edcb-4473-b2e0-bd7de49bb4be",
    createdAt:"2026-07-27T10:00:00.000Z"
    }
    }
    }
    }
    })
    @ApiResponse({
    status:400,
    description:"Invalid listing data",
    schema:{
    example:{
    error:{
    code:"VALIDATION_ERROR",
    message:"Invalid listing data",
    statusCode:400
    }
    }
    }
    })
    @ApiResponse({
    status:404,
    description:"Category not found",
    schema:{
    example:{
    error:{
    code:"CATEGORY_NOT_FOUND",
    message:"Category does not exist",
    statusCode:404
    }
    }
    }
    })
    createListing(
    @CurrentUser() user:JwtPayload,
    @Body() dto:CreateListingDto,
    ){
    
    return this.listingService.createListing(
    user.sub,
    dto
    );
    
    }
    
    
    // =====================================================
    // GET PUBLIC LISTINGS
    // =====================================================
    
    
    @Get()
    @ApiOperation({
    summary:"Get public listings",
    description:
    "Returns approved listings only with optional filters."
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
    price:"120000",
    listingType:"buy",
    status:"approved",
    category:{
    id:"80633e99-ab79-4625-88b6-e7fefc2982bc",
    name:"Villa"
    },
    images:[
    {
    id:"image-id",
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
    
    
    // =====================================================
    // GET MY LISTINGS
    // =====================================================
    
    
    @Get("mine")
    @ApiOperation({
    summary:"Get my listings",
    description:
    "Returns listings created by authenticated user."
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
"Returns complete listing details including category, images and real estate or car details."
})
@ApiParam({
name:"id",
format:"uuid",
description:"Listing UUID"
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
id:"image-id",
imageUrl:"/uploads/apartment.jpg",
orderIndex:0
}
],

realEstateDetail:{
areaResidential:120,
rooms:3,
floors:2,
region:"As-Suwayda",
village:"Salkhad",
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
schema:{
example:{
error:{
code:"LISTING_NOT_FOUND",
message:"Listing does not exist",
statusCode:404
}
}
}
})
getListingById(
@Param("id",ParseUUIDPipe) id:string,
){

return this.listingService.getListingById(id);

}


// =====================================================
// UPDATE LISTING
// =====================================================


@Patch(":id")
@ApiOperation({
summary:"Update listing",
description:
"Updates an existing listing. Updated listings are sent again for admin review."
})
@ApiParam({
name:"id",
format:"uuid",
description:"Listing UUID"
})
@ApiResponse({
status:200,
description:"Listing updated successfully",
schema:{
example:{
message:"Listing updated successfully and submitted for review",
data:{
listing:{
id:"850a3681-9c21-4f05-a097-1b7cd9c21299",
title:"Updated apartment",
price:"60000",
listingType:"buy",
status:"pending",
updatedAt:"2026-07-27T10:00:00.000Z"
}
}
}
}
})
@ApiResponse({
status:400,
description:"Invalid update data",
schema:{
example:{
error:{
code:"VALIDATION_ERROR",
message:"Invalid update data",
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
message:"Listing does not exist",
statusCode:404
}
}
}
})
updateListing(
@Param("id",ParseUUIDPipe) id:string,
@CurrentUser() user:JwtPayload,
@Body() dto:UpdateListingDto,
){

return this.listingService.updateListing(
id,
user.sub,
dto
);

}


// =====================================================
// SUBMIT REJECTED LISTING
// =====================================================


@Patch(":id/submit")
@ApiOperation({
summary:"Submit rejected listing again",
description:
"Allows the owner to resubmit a rejected listing after fixing the issues."
})
@ApiParam({
name:"id",
format:"uuid",
description:"Listing UUID"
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
description:"Cannot submit listing",
schema:{
example:{
error:{
code:"INVALID_LISTING_STATUS",
message:"Only rejected listings can be submitted again",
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
message:"Listing does not exist",
statusCode:404
}
}
}
})
submitListing(
@Param("id",ParseUUIDPipe) id:string,
@CurrentUser() user:JwtPayload,
){

return this.listingService.submitListing(
id,
user.sub
);

}


// =====================================================
// DELETE LISTING
// =====================================================


@Delete(":id")
@ApiOperation({
summary:"Delete listing",
description:
"Permanently deletes listing and related details."
})
@ApiParam({
name:"id",
format:"uuid",
description:"Listing UUID"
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
schema:{
example:{
error:{
code:"LISTING_NOT_FOUND",
message:"Listing does not exist",
statusCode:404
}
}
}
})
deleteListing(
@Param("id",ParseUUIDPipe) id:string,
@CurrentUser() user:JwtPayload,
){

return this.listingService.deleteListing(
id,
user.sub
);

}

}
