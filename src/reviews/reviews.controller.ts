// import {
//   Controller,
//   Post,
//   Get,
//   Patch,
//   Delete,
//   Param,
//   Body,
//   UseGuards,
//   ParseUUIDPipe,
// } from '@nestjs/common';
// import { AuthGuard } from '@nestjs/passport';
// import {
//   ApiTags,
//   ApiBearerAuth,
//   ApiOperation,
//   ApiResponse,
// } from '@nestjs/swagger';
// import { ReviewsService } from './reviews.service';
// import { CreateReviewDto } from './dto/create-review.dto';
// import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
// import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
// import { UpdateReviewDto } from './dto/ update-review.dto';

// @ApiTags('Reviews')
// @ApiBearerAuth('access-token')
// @Controller('reviews')
// export class ReviewsController {
//   constructor(private readonly reviewsService: ReviewsService) {}

//   @Post('listings/:listingId')
//   @UseGuards(AuthGuard('jwt'))
//   @ApiOperation({ summary: 'Create a new review for a listing' })
//   createReview(
//     @Param('listingId', ParseUUIDPipe) listingId: string,
//     @CurrentUser() user: JwtPayload,
//     @Body() dto: CreateReviewDto,
//   ) {
//     return this.reviewsService.createReview(listingId, user.sub, dto);
//   }

//   @Get('listings/:listingId')
//   @ApiOperation({ summary: 'Get all approved reviews for a listing' })
//   getListingReviews(@Param('listingId', ParseUUIDPipe) listingId: string) {
//     return this.reviewsService.getListingReviews(listingId);
//   }

//   @Patch(':id')
//   @UseGuards(AuthGuard('jwt'))
//   @ApiOperation({ summary: 'Update your own review' })
//   updateReview(
//     @Param('id', ParseUUIDPipe) id: string,
//     @CurrentUser() user: JwtPayload,
//     @Body() dto: UpdateReviewDto,
//   ) {
//     return this.reviewsService.updateReview(id, user.sub, dto);
//   }

//   @Delete(':id')
//   @UseGuards(AuthGuard('jwt'))
//   @ApiOperation({ summary: 'Delete your own review' })
//   deleteReview(
//     @Param('id', ParseUUIDPipe) id: string,
//     @CurrentUser() user: JwtPayload,
//   ) {
//     return this.reviewsService.deleteReview(id, user.sub);
//   }
// }
