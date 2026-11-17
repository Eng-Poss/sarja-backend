import { Category, CategoryType, Currency, Listing, ListingStatus, Prisma } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateListingDto } from '../dto/create-listing.dto';
import { UpdateListingDto } from '../dto/update-listing.dto';
import { Injectable } from '@nestjs/common';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';

@Injectable()
export class ListingTransactionHelper {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: SupabaseStorageService,
  ) {}

  public async createListingTransaction(
    userId: string,
    dto: CreateListingDto,
    category: Category,
    detailType: CategoryType,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const rawPriceValue =
        dto.price?.Value !== undefined
          ? dto.price.Value
          : (dto.price as any)?.value;
      const priceValue =
        rawPriceValue !== undefined ? Number(rawPriceValue) : 0;

      let currency: Currency = Currency.Dollar;
      const rawCurrency = dto.price?.Currency || (dto.price as any)?.currency;
      if (rawCurrency) {
        const lower = String(rawCurrency).trim().toLowerCase();
        currency =
          lower === 'lira' || lower === 'syp'
            ? Currency.lira
            : Currency.Dollar;
      }

      const listing = await tx.listing.create({
        data: {
          userId,
          title: dto.title,
          description: dto.description,
          priceValue,
          currency,
          categoryId: dto.categoryId, 
          listingType: dto.listingType,
        },
      });
      if (detailType === CategoryType.car) {
        const { parts, ...carDetailData } = dto.carDetail!;

        await tx.carDetail.create({
          data: {
            listingId: listing.id,
            ...carDetailData, 
          },
        });
      }
      if (detailType === CategoryType.real_estate) {
        const realEstateDetail = dto.realEstateDetail!;

        await tx.realEstateDetail.create({
          data: {
            listingId: listing.id,
            subCategoryId: realEstateDetail.subCategoryId, 
            ownershipId: realEstateDetail.ownershipId,
            areaLand: realEstateDetail.areaLand,
            areaResidential: realEstateDetail.areaResidential, 
            floorNumber: realEstateDetail.floorNumber,   
            totalFloors: realEstateDetail.totalFloors, 
            rooms: realEstateDetail.rooms,
            governorateId: realEstateDetail.governorateId,
            districtId: realEstateDetail.districtId,
            villageId: realEstateDetail.villageId,
            street: realEstateDetail.street,
            landmark: realEstateDetail.landmark,
            latitude: realEstateDetail.latitude,
            longitude: realEstateDetail.longitude,
          },
        });
      }
      return {
        message: 'Listing created successfully',
        data: {
          listing: {
            id: listing.id,
            title: listing.title,
            description: listing.description,
            price: {
              Currency: listing.currency,
              Value: Number(listing.priceValue),
            },
            status: listing.status,
          },
        },
      };
    });
  }

  public async updateListingTransaction(
    listing: Listing,
    dto: UpdateListingDto,
    category: Category | null,
    detailType: CategoryType | null,
    forcePending: boolean = true,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const updateData: Prisma.ListingUncheckedUpdateInput = {
        title: dto.title,
        description: dto.description,
        listingType: dto.listingType,
        categoryId: category?.id,
        status: forcePending ? ListingStatus.pending : listing.status,
      };

      if (dto.price) {
        const rawCurrency = dto.price.Currency || (dto.price as any).currency;
        const rawValue =
          dto.price.Value !== undefined
            ? dto.price.Value
            : (dto.price as any).value;

        if (rawCurrency) {
          const lower = String(rawCurrency).trim().toLowerCase();
          updateData.currency =
            lower === 'lira' || lower === 'syp'
              ? Currency.lira
              : Currency.Dollar;
        }

      const updatedListing = await tx.listing.update({
        where: {
          id: listing.id,
        },
        data: updateData,
      });

      // =========================
      // Car Detail
      // =========================

      if (detailType === CategoryType.car && dto.carDetail) {
        const { parts, ...carDetailData } = dto.carDetail;

        await tx.carDetail.update({
          where: {
            listingId: listing.id,
          },
          data: carDetailData,
        });

        if (parts) {
          const car = await tx.carDetail.findUnique({
            where: {
              listingId: listing.id,
            },
            select: {
              id: true,
            },
          });

          if (car) {
            await tx.carPart.deleteMany({
              where: {
                carDetailId: car.id,
              },
            });
          }
        }
      }

      // =========================
      // Real Estate Detail
      // =========================

      if (detailType === CategoryType.real_estate && dto.realEstateDetail) {
        await tx.realEstateDetail.update({
          where: {
            listingId: listing.id,
          },
          data: dto.realEstateDetail,
        });
      }

      return {
        message: forcePending
          ? 'Listing updated successfully and submitted for review'
          : 'Listing updated successfully by admin',
        data: {
          listing: {
            id: updatedListing.id,
            title: updatedListing.title,
            description: updatedListing.description,
            price: {
              Currency: updatedListing.currency,
              Value: Number(updatedListing.priceValue),
            },
            listingType: updatedListing.listingType,
            status: updatedListing.status,
            categoryId: updatedListing.categoryId,
          },
        },
      };
    }
  }
  ); 
  }
  async deleteListingTransaction(listing: Listing) {
    const images = await this.prisma.listingImage.findMany({
      where: { listingId: listing.id },
      select: { imageUrl: true },
    });
    const imageUrls = images.map((img) => img.imageUrl);

    await this.prisma.$transaction(async (tx) => {

      await tx.review.deleteMany({
        where: { listingId: listing.id },
      });
      // حذف قطع السيارة
      const carDetail = await tx.carDetail.findUnique({
        where: { listingId: listing.id },
        select: { id: true },
      });

      if (carDetail) {
        await tx.carPart.deleteMany({ where: { carDetailId: carDetail.id } });
        await tx.carDetail.delete({ where: { listingId: listing.id } });
      }

      // حذف تفاصيل العقار
      await tx.realEstateDetail.deleteMany({
        where: { listingId: listing.id },
      });

      // حذف سجلات الصور من قاعدة البيانات
      await tx.listingImage.deleteMany({ where: { listingId: listing.id } });

      // حذف الإعلان
      await tx.listing.delete({ where: { id: listing.id } });
    });

    if (imageUrls.length > 0) {
      Promise.all(
        imageUrls.map((url) =>
          this.storageService.deleteImage(url).catch((err) => {
            console.error(`فشل حذف الصورة من Supabase: ${url}`, err);
          }),
        ),
      );
    }

    return {
      message: 'Listing and associated images deleted successfully',
    };
  }
}
