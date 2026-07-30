import { Module } from "@nestjs/common";
import { ListingController } from "./listing.controller";
import { ListingService } from "./listing.service";
import { ListingValidationHelper } from "./helpers/listing-validation.helper";
import { ListingTransactionHelper } from "./helpers/listing-transaction.helper";
import { ListingStatusHelper } from "./helpers/listing-status.helper";
import { AdminListingController } from "./admin-listing.controller";
import { SupabaseStorageService } from "src/storage/supabase-storage.service";

@Module({
    controllers : [ListingController,AdminListingController],
    providers : [
        ListingService,
        ListingValidationHelper,
        ListingTransactionHelper,
        ListingStatusHelper,
        SupabaseStorageService
    ]
})
export class ListingModule{
    constructor(
        private readonly validation: ListingValidationHelper,

        private readonly transaction: ListingTransactionHelper,
    
        private readonly status: ListingStatusHelper,
    ){}
}
