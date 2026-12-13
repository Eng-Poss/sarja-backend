import { Module } from '@nestjs/common';

import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ReviewValidationHelper } from './helpers/review-validation.helper';
import { AdminReviewsController } from './admin-reviews.controller';

@Module({
  controllers: [ReviewsController, AdminReviewsController],

  providers: [ReviewsService, ReviewValidationHelper],

  exports: [ReviewsService],
})
export class ReviewsModule {}
