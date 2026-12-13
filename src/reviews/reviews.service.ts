import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ReviewStatus } from '@prisma/client';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { PrismaService } from 'src/prisma/prisma.service';
import { AdminCreateReviewDto } from './dto/admin-create-review.dto';
import { CreateReviewDto } from './dto/create-review.dto';
import { UpdateReviewDto } from './dto/update-review.dto';
import { ReviewValidationHelper } from './helpers/review-validation.helper';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationHelper: ReviewValidationHelper,
  ) {}

  async createReview(listingId: string, userId: string, dto: CreateReviewDto) {
    const listing = await this.validationHelper.validateListing(listingId);

    if (listing.userId === userId) {
      throw new ForbiddenException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'You cannot review your own listing',
      });
    }

    try {
      const review = await this.prisma.review.create({
        data: {
          listingId,
          userId,
          rating: dto.rating,
          comment: dto.comment,
          status: ReviewStatus.pending,
        },
      });

      return {
        message: 'Review submitted successfully and pending admin approval',
        data: { review },
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException({
          code: ErrorCode.REVIEW_ALREADY_EXISTS,
          message: 'You already reviewed this listing',
        });
      }
      throw error;
    }
  }

  async getListingReviews(listingId: string) {
    await this.validationHelper.validateListing(listingId);

    const reviews = await this.prisma.review.findMany({
      where: {
        listingId,
        status: ReviewStatus.approved,
      },
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
            lastName: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Reviews retrieved successfully',
      data: { reviews },
    };
  }

  async updateReview(id: string, userId: string, dto: UpdateReviewDto) {
    const review = await this.validationHelper.validateReviewOwner(id, userId);

    const updatedReview = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id },
        data: {
          ...(dto.rating !== undefined && { rating: dto.rating }),
          ...(dto.comment !== undefined && { comment: dto.comment }),
          status: ReviewStatus.pending,
        },
      });
      await this.updateListingRating(review.listingId, tx);
      return updated;
    });

    return {
      message: 'Review updated successfully and pending re-approval',
      data: { review: updatedReview },
    };
  }

  async deleteReview(id: string, userId: string) {
    const review = await this.validationHelper.validateReviewOwner(id, userId);

    await this.prisma.$transaction(async (tx) => {
      await tx.review.delete({ where: { id } });
      await this.updateListingRating(review.listingId, tx);
    });

    return { message: 'Review deleted successfully' };
  }

  async getPendingReviews() {
    const reviews = await this.prisma.review.findMany({
      where: { status: ReviewStatus.pending },
      include: {
        listing: { select: { id: true, title: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return { message: 'Pending reviews retrieved', data: { reviews } };
  }

  async moderateReview(reviewId: string, status: ReviewStatus) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException({
        code: ErrorCode.REVIEW_NOT_FOUND,
        message: 'Review not found',
      });
    }

    const updatedReview = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.review.update({
        where: { id: reviewId },
        data: { status },
      });
      await this.updateListingRating(review.listingId, tx);
      return updated;
    });

    return {
      message: `Review ${status} successfully`,
      data: { review: updatedReview },
    };
  }

  private async updateListingRating(
    listingId: string,
    db: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const aggregation = await db.review.aggregate({
      where: {
        listingId,
        status: ReviewStatus.approved,
      },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await db.listing.update({
      where: { id: listingId },
      data: {
        rating: aggregation._avg.rating
          ? new Prisma.Decimal(aggregation._avg.rating.toFixed(1))
          : null,
        reviewCount: aggregation._count.rating,
      },
    });
  }

  async adminCreateReview(dto: AdminCreateReviewDto) {
    const listing = await this.prisma.listing.findUnique({
      where: { id: dto.listingId },
    });
    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });
    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }

    try {
      const review = await this.prisma.$transaction(async (tx) => {
        const created = await tx.review.create({
          data: {
            listingId: dto.listingId,
            userId: dto.userId,
            rating: dto.rating,
            comment: dto.comment,
            status: ReviewStatus.approved,
          },
        });
        await this.updateListingRating(dto.listingId, tx);
        return created;
      });

      return {
        message: 'Review added successfully by admin',
        data: { review },
      };
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        throw new BadRequestException({
          code: ErrorCode.REVIEW_ALREADY_EXISTS,
          message: 'This user has already reviewed this listing',
        });
      }
      throw error;
    }
  }
}
