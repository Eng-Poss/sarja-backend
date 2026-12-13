import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { APP_GUARD } from '@nestjs/core';
import { PrismaModule } from './prisma/prisma.module';
import { UsersModule } from './users/users.module';
import { AuthModule } from './auth/auth.module';
import { ListingModule } from './listing/listing.module';
import { CategoryModule } from './category/category.module';
import { ImagesModule } from './images/images.module';
import { ReviewsModule } from './reviews/reviews.module';
import { OwnershipStatusModule } from './ownership-status/ownership-status.module';
import { LoyaltyModule } from './modules/loyalty/loyalty.module';
import { CarsModule } from './cars/cars.module';
import { LocationsModule } from './locations/locations.module';
import { StorageModule } from './storage/storage.module';
import { RateLimitGuard } from './common/guards/rate-limit.guard';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    StorageModule,
    UsersModule,
    AuthModule,
    ListingModule,
    CategoryModule,
    ImagesModule,
    ReviewsModule,
    OwnershipStatusModule,
    LoyaltyModule,
    CarsModule,
    LocationsModule,
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: RateLimitGuard,
    },
  ],
})
export class AppModule {}
