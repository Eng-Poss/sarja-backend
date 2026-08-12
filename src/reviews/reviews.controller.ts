import {
  Controller,
  Get,
  Param,
  Patch,
  Body,
  UseGuards,
  ParseUUIDPipe,
  BadRequestException,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { Roles } from 'src/auth/decorators/roles.decorator';
import { UserRole, ReviewStatus } from '@prisma/client'; // ✅ استيراد ReviewStatus
import { ReviewsService } from './reviews.service';
import { ApiTags, ApiBearerAuth, ApiOperation } from '@nestjs/swagger';

@ApiTags('Admin Reviews')
@ApiBearerAuth('access-token')
@Controller('admin/reviews')
@UseGuards(AuthGuard('jwt'))
@Roles(UserRole.admin) // ✅ للأدمن فقط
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
    @Body('status') status: ReviewStatus, // ✅ يستقبل 'approved' أو 'rejected'
  ) {
    // التحقق من أن القيمة المدخلة صحيحة
    if (!Object.values(ReviewStatus).includes(status)) {
      throw new BadRequestException('Invalid status. Use approved or rejected');
    }
    return this.reviewsService.moderateReview(id, status);
  }
}
