import { Module } from '@nestjs/common';
import { AdminListingController } from './admin-listing.controller';
import { ListingStatusHelper } from './helpers/listing-status.helper';
import { ListingTransactionHelper } from './helpers/listing-transaction.helper';
import { ListingValidationHelper } from './helpers/listing-validation.helper';
import { ListingController } from './listing.controller';
import { ListingService } from './listing.service';

@Module({
  controllers: [ListingController, AdminListingController],
  providers: [
    ListingService,
    ListingValidationHelper,
    ListingTransactionHelper,
    ListingStatusHelper,
  ],
})
export class ListingModule {}
