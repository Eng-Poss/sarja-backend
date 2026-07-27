import { Controller, UseGuards, Post, Get, Patch, Delete, Body, Query, Param, ParseUUIDPipe } from "@nestjs/common";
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
    ApiQuery,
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

    ) {}

    @Post()
    @ApiOperation({
        summary: 'Create listing',
        description: 'Create a new car or real estate listing.',
    })
    @ApiBody({
        type: CreateListingDto,
    })
    @ApiResponse({
        status:201,
        description:'Listing created successfully',
    })
    @ApiResponse({
        status:400,
        description:'Invalid listing data',
        type:ErrorResponseDto,
    })
    @ApiResponse({
        status:404,
        description:'Category or user not found',
        type:ErrorResponseDto,
    })
    createListing(
        @CurrentUser() user: JwtPayload,
        @Body() dto: CreateListingDto,
    ){
        console.log("CURRENT USER:", user);

        return this.listingService.createListing(
            user.sub,
            dto,
        );
    }

    @Get()
    @ApiOperation({
        summary: 'Get public listings',
        description: 'Returns approved listings with optional filters.',
    })
    @ApiResponse({
        status:200,
        description:'Listings fetched successfully',
    })
    getAllListings(
        @Query() query: GetListingsDto,
    ){
        return this.listingService.getAllListings(query);
    }

    @Get('mine')
    @ApiOperation({
        summary: 'Get my listings',
    })
    @ApiResponse({
        status:200,
        description:'User listings fetched successfully',
    })
    getMyListings(
        @CurrentUser() user: JwtPayload
    ){
        return this.listingService.getMyListings(user.sub);
    }

    @Get(':id')
    @ApiOperation({
        summary: 'Get listing by ID',
    })
    @ApiParam({
        name: 'id',
        format: 'uuid',
    })
    @ApiResponse({
        status:200,
        description:'Listing fetched successfully',
    })
    @ApiResponse({
        status:404,
        description:'Listing not found',
        type:ErrorResponseDto,
    })
    getListingById(
        @Param('id', ParseUUIDPipe) id: string,
    ){
        return this.listingService.getListingById(id);
    }

    @Patch(':id')
    @ApiOperation({
        summary: 'Update listing',
        description:'Updates a listing and sends it back for admin review.',
    })
    @ApiParam({
        name: 'id',
        format: 'uuid',
    })
    @ApiResponse({
        status:200,
        description:'Listing updated successfully and submitted for review',
    })
    @ApiResponse({
        status:400,
        description:'Listing cannot be updated',
        type:ErrorResponseDto,
    })
    @ApiResponse({
        status:404,
        description:'Listing not found',
        type:ErrorResponseDto,
    })
    updateListing(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: JwtPayload,
        @Body() dto: UpdateListingDto,
    ){
        return this.listingService.updateListing(
            id,
            user.sub,
            dto,
        );
    }

    @Patch(':id/submit')
    @ApiOperation({
        summary: 'Submit rejected listing again',
    })
    @ApiParam({
        name: 'id',
        format: 'uuid',
    })
    @ApiResponse({
        status:200,
        description:'Listing submitted successfully',
    })
    @ApiResponse({
        status:400,
        description:'Listing cannot be submitted',
        type:ErrorResponseDto,
    })
    submitListing(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: JwtPayload,
    ){
        return this.listingService.submitListing(
            id,
            user.sub,
        );
    }

    @Delete(':id')
    @ApiOperation({
        summary: 'Delete listing',
    })
    @ApiParam({
        name: 'id',
        format: 'uuid',
    })
    @ApiResponse({
        status:200,
        description:'Listing deleted successfully',
    })
    @ApiResponse({
        status:404,
        description:'Listing not found',
        type:ErrorResponseDto,
    })
    deleteListing(
        @Param('id', ParseUUIDPipe) id: string,
        @CurrentUser() user: JwtPayload,
    ){
        return this.listingService.deleteListing(
            id,
            user.sub,
        );
    }

}