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
import { ApiTags, ApiBearerAuth, ApiOperation, ApiBody, ApiResponse } from '@nestjs/swagger';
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
  @ApiBody({ type: AdminCreateReviewDto })
  @ApiResponse({ 
    status: 201, 
    description: 'تم إضافة التقييم بنجاح',
    schema: {
      example: {
        message: 'Review added successfully by admin',
        data: {
          review: {
            id: '123e4567-e89b-12d3-a456-426614174000',
            listingId: '123e4567-e89b-12d3-a456-426614174001',
            userId: '123e4567-e89b-12d3-a456-426614174002',
            rating: 5,
            comment: 'تم البيع بنجاح، تعامل راقي',
            status: 'approved'
          }
        }
      }
    }
  })
  @ApiResponse({ 
    status: 400, 
    description: 'خطأ في البيانات أو المستخدم قيم هذا الإعلان مسبقاً',
    schema: {
      example: {
        error: {
          code: 'REVIEW_ALREADY_EXISTS',
          message: 'This user has already reviewed this listing',
          statusCode: 400
        }
      }
    }
  })
  @ApiOperation({ summary: 'Admin manually adds a review to a listing' })
  async addReview(@Body() dto: AdminCreateReviewDto) {
    return this.reviewsService.adminCreateReview(dto);
  }
}
