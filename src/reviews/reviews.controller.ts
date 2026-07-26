import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    ParseUUIDPipe,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';


import {
    AuthGuard
} from '@nestjs/passport';



import {
    ReviewsService
} from './reviews.service';



import {
    CurrentUser
} from 'src/auth/decorators/current-user.decorator';



import type {
    JwtPayload
} from 'src/auth/types/jwt-payload.type';



import {
    CreateReviewDto
} from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/ update-review.dto';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';





@ApiTags('Reviews')
@ApiBearerAuth('access-token')
@Controller()
@UseGuards(AuthGuard('jwt'))
export class ReviewsController {



constructor(
private readonly reviewsService:ReviewsService,
){}





@ApiOperation({
    summary: 'Create review for a listing',
})
@ApiResponse({
    status: 201,
    description: 'Review created successfully',
})
@ApiResponse({
    status: 400,
    description: 'Review already exists',
})
@ApiResponse({
    status: 404,
    description: 'Listing not found',
})
@Post('listings/:id/reviews')
createReview(

@Param('id',ParseUUIDPipe) listingId:string,

@CurrentUser() user:JwtPayload,

@Body() dto:CreateReviewDto,

){


return this.reviewsService.createReview(

listingId,

user.sub,

dto,

);


}





@ApiOperation({
    summary: 'Get listing reviews',
})
@ApiResponse({
    status: 200,
    description: 'Reviews retrieved successfully',
})
@ApiResponse({
    status: 404,
    description: 'Listing not found',
})
@Get('listings/:id/reviews')
getReviews(

@Param('id',ParseUUIDPipe) listingId:string,

){


return this.reviewsService.getListingReviews(
listingId
);


}






@ApiOperation({
    summary: 'Update review',
})
@ApiResponse({
    status: 200,
    description: 'Review updated successfully',
})
@ApiResponse({
    status: 403,
    description: 'You are not allowed to update this review',
})
@ApiResponse({
    status: 404,
    description: 'Review not found',
})
@Patch('reviews/:id')

updateReview(

@Param('id',ParseUUIDPipe) id:string,

@CurrentUser() user:JwtPayload,

@Body() dto:UpdateReviewDto,

){


return this.reviewsService.updateReview(

id,

user.sub,

dto,

);


}




@ApiOperation({
    summary: 'Delete review',
})  
@ApiResponse({
    status: 200,
    description: 'Review deleted successfully',
})
@ApiResponse({
    status: 403,
    description: 'You are not allowed to delete this review',
})
@ApiResponse({
    status: 404,
    description: 'Review not found',
    })
@Delete('reviews/:id')

deleteReview(

@Param('id',ParseUUIDPipe) id:string,

@CurrentUser() user:JwtPayload,

){


return this.reviewsService.deleteReview(

id,

user.sub,

);


}


}