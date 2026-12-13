import { ForbiddenException } from '@nestjs/common';
import { ListingStatus, ReviewStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { ReviewValidationHelper } from './helpers/review-validation.helper';
import { ReviewsService } from './reviews.service';

describe('ReviewsService fixes', () => {
  it('forbids listing owner from reviewing their own listing', async () => {
    const validationHelper = {
      validateListing: jest.fn().mockResolvedValue({
        id: 'listing-1',
        userId: 'owner-1',
        status: ListingStatus.approved,
      }),
    } as unknown as ReviewValidationHelper;

    const service = new ReviewsService({} as PrismaService, validationHelper);

    await expect(
      service.createReview('listing-1', 'owner-1', { rating: 5 }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('recalculates listing rating when a review is updated to pending', async () => {
    const txMock = {
      review: {
        update: jest.fn().mockResolvedValue({
          id: 'rev-1',
          listingId: 'listing-1',
          status: ReviewStatus.pending,
        }),
        aggregate: jest.fn().mockResolvedValue({
          _avg: { rating: null },
          _count: { rating: 0 },
        }),
      },
      listing: {
        update: jest.fn().mockResolvedValue({}),
      },
    };
    const prismaMock = {
      $transaction: jest.fn(
        async (fn: (tx: typeof txMock) => Promise<unknown>) => fn(txMock),
      ),
    } as unknown as PrismaService;
    const validationHelper = {
      validateReviewOwner: jest.fn().mockResolvedValue({
        id: 'rev-1',
        listingId: 'listing-1',
        userId: 'user-2',
      }),
    } as unknown as ReviewValidationHelper;

    const service = new ReviewsService(prismaMock, validationHelper);
    await service.updateReview('rev-1', 'user-2', { rating: 2 });

    expect(txMock.listing.update).toHaveBeenCalledWith({
      where: { id: 'listing-1' },
      data: { rating: null, reviewCount: 0 },
    });
  });
});
