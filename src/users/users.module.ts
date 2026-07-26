import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import { PrismaModule } from 'src/prisma/prisma.module';
import { ListingValidationHelper } from 'src/listing/helpers/listing-validation.helper';
import { AdminUsersController } from './admin-users.controller';

@Module({
  imports: [PrismaModule],
  controllers: [UsersController,AdminUsersController,],
  providers: [
    UsersService,
    ListingValidationHelper,
  ]
})
export class UsersModule {
  constructor(
    private readonly validation: ListingValidationHelper,
  ){}
}
