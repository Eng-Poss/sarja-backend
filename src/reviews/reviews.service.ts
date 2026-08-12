import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ReviewStatus } from '@prisma/client'; // ✅ استيراد ReviewStatus
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateReviewDto } from './dto/create-review.dto';
import { ReviewValidationHelper } from './helpers/review-validation.helper';
import { UpdateReviewDto } from './dto/ update-review.dto';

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
          status: ReviewStatus.pending, // ✅ الحالة الافتراضية: بانتظار الموافقة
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
  // 2. جلب التقييمات (للزوار:只显示 الموافق عليها فقط)
  // =====================================================
  async getListingReviews(listingId: string) {
    await this.validationHelper.validateListing(listingId);

    const reviews = await this.prisma.review.findMany({
      where: {
        listingId,
        status: ReviewStatus.approved, // ✅ جلب الموافق عليها فقط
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
        status: ReviewStatus.pending, // ✅ إعادة التعليق عند التعديل حتى يراجعه الأدمن مجدداً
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

    // ✅ تحديث متوسط تقييم الإعلان بناءً على التقييمات الموافق عليها فقط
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
        status: ReviewStatus.approved, // ✅ احتساب المتوسط للتقييمات الموافق عليها فقط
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
}
