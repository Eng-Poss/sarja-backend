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
    ApiQuery,
    ApiResponse,
    ApiTags,
    } from "@nestjs/swagger";
    
    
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
    "Create a new listing. A listing must be either a car listing OR a real estate listing. Sending both carDetail and realEstateDetail is not allowed. New listings require admin approval."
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
    title:"2019 Toyota Corolla",
    price:"18500.5",
    listingType:"buy",
    status:"pending",
    categoryId:"ed281bae-9f7c-4f25-8ff7-10ed8b79fcb0",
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
    "Returns approved listings only. Supports filtering by category, price and listing type."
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
    imageUrl:"https://example.com/villa.jpg",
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
    "Returns all listings created by authenticated user."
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
    id:"a4318a57-341f-45e1-8c98-12941bb54ae7",
    title:"2019 Toyota Corolla in excellent condition",
    description:"Single owner, full service history, no accidents.",
    price:"18500.5",
    listingType:"buy",
    status:"pending",
    
    category:{
    id:"ed281bae-9f7c-4f25-8ff7-10ed8b79fcb0",
    name:"Toyota"
    },
    
    thumbnail:
    "https://example.com/car.jpg",
    
    images:[
    {
    id:"74790ecb-0c0e-46d3-a227-0279395a215e",
    imageUrl:"https://example.com/car.jpg",
    orderIndex:0
    }
    ],
    
    carDetail:{
    company:"Toyota",
    model:"Corolla",
    year:2019
    },
    
    realEstateDetail:null,
    
    isFeatured:false,
    isReserved:false,
    reviewCount:0,
    
    createdAt:"2026-07-27T09:35:43.685Z",
    updatedAt:"2026-07-27T09:35:43.685Z"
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

// =====================================================
// GET REAL ESTATE LISTINGS
// =====================================================

@Get('real-estate')
@ApiOperation({
    summary: 'Get real estate listings',
    description: 'Returns approved real estate listings.',
  })
  @ApiQuery({ name: 'region', required: false, example: 'Swaida' })
  @ApiQuery({ name: 'village', required: false, example: 'Salkhad' })
  @ApiQuery({ name: 'minArea', required: false, example: 100 })
  @ApiQuery({ name: 'maxArea', required: false, example: 500 })
  @ApiQuery({ name: 'ownershipId', required: false, example: 'fdfac0e4-6472-4774-ab7f-7ff85511ea8a' })
  @ApiQuery({ name: 'listingType', required: false, example: 'buy' })
  @ApiQuery({ name: 'minPrice', required: false, example: 20000 })
  @ApiQuery({ name: 'maxPrice', required: false, example: 150000 })
  @ApiQuery({ name: 'search', required: false, example: 'villa' })
  @ApiResponse({
    status: 200,
    description: 'Real estate listings fetched successfully',
  })
getRealEstateListings(@Query() query: GetListingsDto) {
  return this.listingService.getRealEstateListings(query);
}

// =====================================================
// GET CAR LISTINGS
// =====================================================

@Get('cars')
@ApiOperation({
    summary: 'Get car listings',
    description: 'Returns approved car listings. ',
  })
  @ApiQuery({ name: 'company', required: false, example: 'Toyota' })
  @ApiQuery({ name: 'model', required: false, example: 'Corolla' })
  @ApiQuery({ name: 'minYear', required: false, example: 2018 })
  @ApiQuery({ name: 'maxYear', required: false, example: 2025 })
  @ApiQuery({ name: 'minPrice', required: false, example: 10000 })
  @ApiQuery({ name: 'maxPrice', required: false, example: 30000 })
  @ApiQuery({ name: 'transmission', required: false, example: 'automatic' })
  @ApiQuery({ name: 'registrationType', required: false, example: 'old' })
  @ApiQuery({ name: 'mechanicalCondition', required: false, example: 'clean' })
  @ApiQuery({ name: 'search', required: false, example: 'Corolla' })
  @ApiResponse({
    status: 200,
    description: 'Car listings fetched successfully',
  })
getCarListings(@Query() query: GetListingsDto) {
  return this.listingService.getCarListings(query);
}
@Get(":id")
@ApiOperation({
summary:"Get listing by ID",
description:
"Returns complete listing details. The listing contains either carDetail or realEstateDetail, never both."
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

title:"2019 Toyota Corolla in excellent condition",

description:
"Single owner, full service history, no accidents.",

price:"18500.5",

listingType:"buy",

status:"approved",

category:{
id:"ed281bae-9f7c-4f25-8ff7-10ed8b79fcb0",
name:"Toyota"
},

images:[
{
id:"image-id",
imageUrl:"https://example.com/car.jpg",
orderIndex:0
}
],

carDetail:{
company:"Toyota",
model:"Corolla",
year:2019,
odometer:85000,
registrationType:"old",
transmission:"automatic",
mechanicalCondition:"clean"
},

realEstateDetail:null,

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
"Updates an existing listing. Updated listings return to pending status and require admin approval again."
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

title:"Updated Toyota Corolla",

price:"19000",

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
"Allows the owner to submit a rejected listing again after fixing the problems."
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
description:"Invalid listing status",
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
"Permanently deletes the listing and its related details. Only the owner of the listing can delete it."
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