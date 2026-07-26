import { Module } from '@nestjs/common';

import { ReviewsController } from './reviews.controller';
import { ReviewsService } from './reviews.service';
import { ReviewValidationHelper } from './helpers/review-validation.helper';


@Module({
    controllers: [
        ReviewsController,
    ],

    providers: [
        ReviewsService,
        ReviewValidationHelper,
    ],

    exports: [
        ReviewsService,
    ],
})
export class ReviewsModule {}