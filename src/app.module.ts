import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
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
@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
    }),
    PrismaModule,
    UsersModule,
    AuthModule,
    ListingModule,
    CategoryModule,
    ImagesModule,
    ReviewsModule,
    OwnershipStatusModule,
    LoyaltyModule,
    CarsModule,
    LocationsModule
  ],
})
export class AppModule {}
