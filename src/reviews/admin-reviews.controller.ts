import {
  Controller,
  Get,
  Post,
  Patch,
  Param,
  Body,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UserRole, ReviewStatus } from '@prisma/client';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiQuery, ApiResponse } from '@nestjs/swagger';
import { ReviewsService } from './reviews.service';
import { AdminCreateReviewDto } from './dto/admin-create-review.dto';

@ApiTags('Admin Reviews')
@ApiBearerAuth('access-token')
@Controller('admin/reviews')
@UseGuards(AuthGuard('jwt'))
@Roles(UserRole.admin)
export class AdminReviewsController {
  constructor(private readonly reviewsService: ReviewsService) {}

  @Get('pending')
  @ApiOperation({ summary: 'Get all pending reviews for admin moderation' })
  getPendingReviews() {
    return this.reviewsService.getPendingReviews();
  }

  @Patch(':id/status')
  @ApiOperation({ summary: 'Approve or Reject a review' })
  moderateReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Body('status') status: ReviewStatus,
  ) {
    if (status !== ReviewStatus.approved && status !== ReviewStatus.rejected) {
      throw new BadRequestException(
        'Invalid status. Use "approved" or "rejected"',
      );
    }
    return this.reviewsService.moderateReview(id, status);
  }

  @Post()
  @ApiQuery({ name: 'listingId', required: true, example: 'uuid-here' })
  @ApiQuery({ name: 'userId', required: true, example: 'uuid-here' })
  @ApiQuery({ name: 'rating', required: true, example: 5 })
  @ApiQuery({ name: 'comment', required: false, example: 'Great deal' })
  @ApiResponse({ status: 201, description: 'Review added successfully' })
  @ApiResponse({ status: 400, description: 'Invalid data or duplicate review' })
  @ApiResponse({ status: 404, description: 'Listing or user not found' })
  @ApiOperation({ summary: 'Admin manually adds a review to a listing' })
  async addReview(@Body() dto: AdminCreateReviewDto) {
    return this.reviewsService.adminCreateReview(dto);
  }
}
