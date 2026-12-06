import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ReviewStatus } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewValidationHelper } from './helpers/review-validation.helper';
import { UpdateReviewDto } from './dto/update-review.dto';
import { AdminCreateReviewDto } from './dto/admin-create-review.dto';

@Injectable()
export class ReviewsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationHelper: ReviewValidationHelper,
  ) {}

  // =====================================================
  // 1. إنشاء تقييم (يتم حفظه كمعلق تلقائياً)
  // =====================================================
  async createReview(listingId: string, userId: string, dto: CreateReviewDto) {
    await this.validationHelper.validateListing(listingId);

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

      // ملاحظة: لا نقوم بتحديث تقييم الإعلان هنا، بل عند موافقة الأدمن فقط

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
          code: 'REVIEW_ALREADY_EXISTS',
          message: 'You already reviewed this listing',
        });
      }
      throw error;
    }
  }

  // =====================================================
  // 2. جلب التقييمات (للزوار الموافق عليها فقط)
  // =====================================================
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
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'Reviews retrieved successfully',
      data: { reviews },
    };
  }

  // =====================================================
  // 3. تحديث التقييم (يظل معلقاً إذا تم تعديله)
  // =====================================================
  async updateReview(id: string, userId: string, dto: UpdateReviewDto) {
    const review = await this.validationHelper.validateReviewOwner(id, userId);

    const updatedReview = await this.prisma.review.update({
      where: { id },
      data: {
        ...dto,
        status: ReviewStatus.pending,
      },
    });

    return {
      message: 'Review updated successfully and pending re-approval',
      data: { review: updatedReview },
    };
  }

  // =====================================================
  // 4. حذف التقييم
  // =====================================================
  async deleteReview(id: string, userId: string) {
    const review = await this.validationHelper.validateReviewOwner(id, userId);

    await this.prisma.review.delete({ where: { id } });
    await this.updateListingRating(review.listingId);

    return { message: 'Review deleted successfully' };
  }

  // =====================================================
  // 5. دوال خاصة بالأدمن (Admin Actions)
  // =====================================================

  // جلب جميع التقييمات المعلقة للأدمن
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

  // موافقة أو رفض تقييم (الأهم!)
  async moderateReview(reviewId: string, status: ReviewStatus) {
    const review = await this.prisma.review.findUnique({
      where: { id: reviewId },
    });
    if (!review) {
      throw new NotFoundException({
        code: 'REVIEW_NOT_FOUND',
        message: 'Review not found',
      });
    }

    const updatedReview = await this.prisma.review.update({
      where: { id: reviewId },
      data: { status },
    });

    //  تحديث متوسط تقييم الإعلان بناءً على التقييمات الموافق عليها فقط
    await this.updateListingRating(review.listingId);

    return {
      message: `Review ${status} successfully`,
      data: { review: updatedReview },
    };
  }

  // =====================================================
  // 6. حساب متوسط التقييم (يحتسب الموافق عليها فقط)
  // =====================================================
  private async updateListingRating(listingId: string) {
    const aggregation = await this.prisma.review.aggregate({
      where: {
        listingId,
        status: ReviewStatus.approved,
      },
      _avg: { rating: true },
      _count: { rating: true },
    });

    await this.prisma.listing.update({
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
        code: 'LISTING_NOT_FOUND',
        message: 'Listing not found',
      });
    }

    const user = await this.prisma.user.findUnique({
      where: { id: dto.userId },
    });
    if (!user) {
      throw new NotFoundException({
        code: 'USER_NOT_FOUND',
        message: 'User not found',
      });
    }

    try {
      const review = await this.prisma.review.create({
        data: {
          listingId: dto.listingId,
          userId: dto.userId,
          rating: dto.rating,
          comment: dto.comment,
          status: ReviewStatus.approved,
        },
      });

      await this.updateListingRating(dto.listingId);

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
          code: 'REVIEW_ALREADY_EXISTS',
          message: 'This user has already reviewed this listing',
        });
      }
      throw error;
    }
  }
}
