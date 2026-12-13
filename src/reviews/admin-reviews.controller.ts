import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiBody,
  ApiOperation,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import { UserRole } from '@prisma/client';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import { RolesGuard } from 'src/auth/guards/roles.guard';
import { AdminCreateReviewDto } from './dto/admin-create-review.dto';
import { ModerateReviewDto } from './dto/moderate-review.dto';
import { ReviewsService } from './reviews.service';

@ApiTags('Admin Reviews')
@ApiBearerAuth('access-token')
@Controller('admin/reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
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
  @ApiResponse({ status: 200, description: 'Status updated successfully' })
  @ApiResponse({ status: 400, description: 'Invalid status' })
  moderateReview(
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ModerateReviewDto,
  ) {
    return this.reviewsService.moderateReview(id, dto.status);
  }

  @Post()
  @ApiOperation({
    summary: 'Admin manually adds a review to a listing',
  })
  @ApiBody({
    schema: {
      type: 'object',
      properties: {
        listingId: {
          type: 'string',
          format: 'uuid',
          example: '1941c06f-1362-4f8d-95ba-f44869155f53',
        },
        userId: {
          type: 'string',
          format: 'uuid',
          example: '7d277e8a-7175-44c4-9fb9-e57ceaafc12a',
        },
        rating: {
          type: 'integer',
          minimum: 1,
          maximum: 5,
          example: 5,
          description: 'التقييم من 1 إلى 5',
        },
        comment: {
          type: 'string',
          example: 'تم البيع بنجاح، تعامل راقي',
        },
      },
      required: ['listingId', 'userId', 'rating'],
    },
  })
  @ApiResponse({ status: 201, description: 'Review added successfully' })
  @ApiResponse({ status: 400, description: 'Invalid data or duplicate review' })
  @ApiResponse({ status: 404, description: 'Listing or user not found' })
  async addReview(@Body() dto: AdminCreateReviewDto) {
    return this.reviewsService.adminCreateReview(dto);
  }
}
