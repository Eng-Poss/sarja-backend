import { BadRequestException, NotFoundException } from '@nestjs/common';
import {
  Currency,
  Listing,
  ListingStatus,
  ListingType,
  UserRole,
} from '@prisma/client';
import type { Request } from 'express';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { ListingStatusHelper } from './helpers/listing-status.helper';
import { ListingTransactionHelper } from './helpers/listing-transaction.helper';
import { ListingValidationHelper } from './helpers/listing-validation.helper';
import { ListingController } from './listing.controller';
import { ListingService } from './listing.service';

describe('Listing module fixes', () => {
  describe('ListingTransactionHelper.updateListingTransaction', () => {
    it('updates listing when price is omitted and updates priceValue when price is provided', async () => {
      const updatedRecord: Listing = {
        id: 'listing-1',
        userId: 'user-1',
        officeId: null,
        categoryId: 'cat-1',
        title: 'Updated Title',
        description: 'Desc',
        priceValue: 25000 as unknown as Listing['priceValue'],
        currency: Currency.Dollar,
        listingType: ListingType.buy,
        status: ListingStatus.pending,
        rating: null,
        notes: null,
        createdAt: new Date(),
        updatedAt: new Date(),
        isFeatured: false,
        isReserved: false,
        reviewCount: 0,
      };

      const txMock = {
        listing: { update: jest.fn().mockResolvedValue(updatedRecord) },
      };
      const prismaMock = {
        $transaction: jest.fn(
          async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
        ),
      } as unknown as PrismaService;
      const storageMock = {} as SupabaseStorageService;

      const helper = new ListingTransactionHelper(prismaMock, storageMock);
      const baseListing = { ...updatedRecord, title: 'Old Title' };

      const resNoPrice = await helper.updateListingTransaction(
        baseListing,
        { title: 'Updated Title' },
        null,
        null,
        true,
      );
      expect(resNoPrice.data.listing.title).toBe('Updated Title');
      expect(txMock.listing.update).toHaveBeenCalledTimes(1);

      await helper.updateListingTransaction(
        baseListing,
        { price: { Currency: Currency.lira, Value: 5000000 } },
        null,
        null,
        false,
      );
      expect(txMock.listing.update).toHaveBeenLastCalledWith({
        where: { id: 'listing-1' },
        data: {
          status: ListingStatus.pending,
          currency: Currency.lira,
          priceValue: 5000000,
        },
      });
    });
  });

  describe('ListingService visibility & query bounds', () => {
    it('hides non-approved listings from guests while allowing owner and admin', async () => {
      const pendingListing = {
        id: 'listing-1',
        userId: 'owner-1',
        status: ListingStatus.pending,
        priceValue: 1000,
        currency: Currency.Dollar,
        images: [],
      };
      const prismaMock = {
        listing: { findUnique: jest.fn().mockResolvedValue(pendingListing) },
      } as unknown as PrismaService;

      const service = new ListingService(
        prismaMock,
        {} as ListingValidationHelper,
        {} as ListingTransactionHelper,
        {} as ListingStatusHelper,
        {} as SupabaseStorageService,
      );

      await expect(service.getListingById('listing-1')).rejects.toThrow(
        NotFoundException,
      );

      const ownerRes = await service.getListingById('listing-1', {
        sub: 'owner-1',
        phone: '0999123456',
        role: UserRole.user,
      });
      expect(ownerRes.data.listing.id).toBe('listing-1');

      const adminRes = await service.getListingById('listing-1', {
        sub: 'admin-1',
        phone: '0999000000',
        role: UserRole.admin,
      });
      expect(adminRes.data.listing.id).toBe('listing-1');
    });

    it('caps limit at 100 and applies minPrice=0', async () => {
      const findManyMock = jest.fn().mockResolvedValue([]);
      const prismaMock = {
        listing: {
          findMany: findManyMock,
          count: jest.fn().mockResolvedValue(0),
        },
        $transaction: jest.fn((ops: Promise<unknown>[]) => Promise.all(ops)),
      } as unknown as PrismaService;

      const service = new ListingService(
        prismaMock,
        {} as ListingValidationHelper,
        {} as ListingTransactionHelper,
        {} as ListingStatusHelper,
        {} as SupabaseStorageService,
      );

      const result = await service.getAllListings({
        limit: 999999,
        minPrice: 0,
      });

      expect(result.data.pagination.limit).toBe(100);
      expect(findManyMock).toHaveBeenCalledWith(
        expect.objectContaining({
          take: 100,
          where: {
            status: ListingStatus.approved,
            priceValue: { gte: 0 },
          },
        }),
      );
    });
  });

  describe('ListingController.createListing validation', () => {
    it('rejects null JSON and non-whitelisted DTO properties instead of crashing', async () => {
      const listingServiceMock = {
        createListingWithImages: jest.fn(),
      } as unknown as ListingService;

      const controller = new ListingController(listingServiceMock);
      const user = {
        sub: 'user-1',
        phone: '0999123456',
        role: UserRole.user,
      };
      const req = {
        headers: {},
        socket: { remoteAddress: '127.0.0.1' },
      } as unknown as Request;

      await expect(
        controller.createListing(user, 'null', undefined, req),
      ).rejects.toThrow(BadRequestException);

      await expect(
        controller.createListing(
          user,
          JSON.stringify({ title: 'Test', maliciousField: 'hack' }),
          undefined,
          req,
        ),
      ).rejects.toThrow(BadRequestException);
    });
  });
});
