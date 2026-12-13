import { BadRequestException, Injectable, Logger } from '@nestjs/common';
import {
  Category,
  CategoryType,
  Currency,
  Listing,
  ListingStatus,
  Prisma,
} from '@prisma/client';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { CreateCarDetailDto } from '../dto/create-car-detail.dto';
import { CreateListingDto } from '../dto/create-listing.dto';
import { CreateRealEstateDetailDto } from '../dto/create-real-estate-detail.dto';
import { UpdateListingDto } from '../dto/update-listing.dto';

@Injectable()
export class ListingTransactionHelper {
  private readonly logger = new Logger(ListingTransactionHelper.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: SupabaseStorageService,
  ) {}

  private extractPrice(price: unknown): {
    currency?: Currency;
    value?: number;
  } {
    if (!price || typeof price !== 'object') {
      return {};
    }
    const raw = price as Record<string, unknown>;
    const rawCurrency = raw.Currency ?? raw.currency;
    const rawValue = raw.Value !== undefined ? raw.Value : raw.value;

    let currency: Currency | undefined;
    if (typeof rawCurrency === 'string' && rawCurrency.trim().length > 0) {
      const lower = rawCurrency.trim().toLowerCase();
      currency =
        lower === 'lira' || lower === 'syp' ? Currency.lira : Currency.Dollar;
    }

    const value =
      rawValue !== undefined && rawValue !== null
        ? Number(rawValue)
        : undefined;

    return { currency, value };
  }

  private pickCarDetailFields(
    car: Partial<CreateCarDetailDto>,
  ): Omit<Prisma.CarDetailUncheckedUpdateInput, 'id' | 'listingId'> {
    return {
      ...(car.company !== undefined && { company: car.company }),
      ...(car.model !== undefined && { model: car.model }),
      ...(car.brandId !== undefined && { brandId: car.brandId }),
      ...(car.modelId !== undefined && { modelId: car.modelId }),
      ...(car.bodyType !== undefined && { bodyType: car.bodyType }),
      ...(car.year !== undefined && { year: car.year }),
      ...(car.odometer !== undefined && { odometer: car.odometer }),
      ...(car.transmission !== undefined && { transmission: car.transmission }),
      ...(car.mechanicalCondition !== undefined && {
        mechanicalCondition: car.mechanicalCondition,
      }),
      ...(car.usedPartsDetails !== undefined && {
        usedPartsDetails: car.usedPartsDetails,
      }),
      ...(car.carClass !== undefined && { carClass: car.carClass }),
      ...(car.registrationType !== undefined && {
        registrationType: car.registrationType,
      }),
      ...(car.fuelType !== undefined && { fuelType: car.fuelType }),
      ...(car.governorateId !== undefined && {
        governorateId: car.governorateId,
      }),
      ...(car.districtId !== undefined && { districtId: car.districtId }),
      ...(car.villageId !== undefined && { villageId: car.villageId }),
      ...(car.street !== undefined && { street: car.street }),
      ...(car.landmark !== undefined && { landmark: car.landmark }),
    };
  }

  private pickRealEstateDetailFields(
    re: Partial<CreateRealEstateDetailDto>,
  ): Omit<Prisma.RealEstateDetailUncheckedUpdateInput, 'id' | 'listingId'> {
    return {
      ...(re.subCategoryId !== undefined && {
        subCategoryId: re.subCategoryId,
      }),
      ...(re.ownershipId !== undefined && { ownershipId: re.ownershipId }),
      ...(re.areaLand !== undefined && { areaLand: re.areaLand }),
      ...(re.areaResidential !== undefined && {
        areaResidential: re.areaResidential,
      }),
      ...(re.floorNumber !== undefined && { floorNumber: re.floorNumber }),
      ...(re.totalFloors !== undefined && { totalFloors: re.totalFloors }),
      ...(re.rooms !== undefined && { rooms: re.rooms }),
      ...(re.governorateId !== undefined && {
        governorateId: re.governorateId,
      }),
      ...(re.districtId !== undefined && { districtId: re.districtId }),
      ...(re.villageId !== undefined && { villageId: re.villageId }),
      ...(re.street !== undefined && { street: re.street }),
      ...(re.landmark !== undefined && { landmark: re.landmark }),
      ...(re.latitude !== undefined && { latitude: re.latitude }),
      ...(re.longitude !== undefined && { longitude: re.longitude }),
    };
  }

  public async createListingTransaction(
    userId: string,
    dto: CreateListingDto,
    _category: Category,
    detailType: CategoryType,
    uploadedImageUrls: string[] = [],
  ) {
    return this.prisma.$transaction(async (tx) => {
      const { currency, value } = this.extractPrice(dto.price);
      const priceValue = value ?? 0;

      const listing = await tx.listing.create({
        data: {
          userId,
          title: dto.title,
          description: dto.description,
          priceValue,
          currency: currency ?? Currency.Dollar,
          categoryId: dto.categoryId,
          listingType: dto.listingType,
        },
      });

      if (detailType === CategoryType.car && dto.carDetail) {
        const carDetail = dto.carDetail;
        const createdCar = await tx.carDetail.create({
          data: {
            listingId: listing.id,
            company: carDetail.company,
            model: carDetail.model,
            brandId: carDetail.brandId,
            modelId: carDetail.modelId,
            bodyType: carDetail.bodyType,
            year: carDetail.year,
            odometer: carDetail.odometer,
            transmission: carDetail.transmission,
            mechanicalCondition: carDetail.mechanicalCondition,
            usedPartsDetails: carDetail.usedPartsDetails,
            carClass: carDetail.carClass,
            registrationType: carDetail.registrationType,
            fuelType: carDetail.fuelType,
            governorateId: carDetail.governorateId,
            districtId: carDetail.districtId,
            villageId: carDetail.villageId,
            street: carDetail.street,
            landmark: carDetail.landmark,
          },
        });

        if (carDetail.parts && carDetail.parts.length > 0) {
          await tx.carPart.createMany({
            data: carDetail.parts.map((part) => ({
              carDetailId: createdCar.id,
              partName: part.partName,
              condition: part.condition,
              notes: part.notes,
            })),
          });
        }
      }

      if (detailType === CategoryType.real_estate && dto.realEstateDetail) {
        const re = dto.realEstateDetail;
        await tx.realEstateDetail.create({
          data: {
            listingId: listing.id,
            subCategoryId: re.subCategoryId,
            ownershipId: re.ownershipId,
            areaLand: re.areaLand,
            areaResidential: re.areaResidential,
            floorNumber: re.floorNumber,
            totalFloors: re.totalFloors,
            rooms: re.rooms,
            governorateId: re.governorateId,
            districtId: re.districtId,
            villageId: re.villageId,
            street: re.street,
            landmark: re.landmark,
            latitude: re.latitude,
            longitude: re.longitude,
          },
        });
      }

      if (uploadedImageUrls.length > 0) {
        await tx.listingImage.createMany({
          data: uploadedImageUrls.map((imageUrl, index) => ({
            listingId: listing.id,
            imageUrl,
            orderIndex: index,
          })),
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
    forcePending = true,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const updateData: Prisma.ListingUncheckedUpdateInput = {
        ...(dto.title !== undefined && { title: dto.title }),
        ...(dto.description !== undefined && { description: dto.description }),
        ...(dto.listingType !== undefined && { listingType: dto.listingType }),
        ...(category?.id !== undefined && { categoryId: category.id }),
        status: forcePending ? ListingStatus.pending : listing.status,
      };

      if (dto.price) {
        const { currency, value } = this.extractPrice(dto.price);
        if (currency !== undefined) {
          updateData.currency = currency;
        }
        if (value !== undefined) {
          updateData.priceValue = value;
        }
      }

      const updatedListing = await tx.listing.update({
        where: { id: listing.id },
        data: updateData,
      });

      if (detailType === CategoryType.car && dto.carDetail) {
        const existingCar = await tx.carDetail.findUnique({
          where: { listingId: listing.id },
          select: { id: true },
        });
        if (!existingCar) {
          throw new BadRequestException({
            code: ErrorCode.INVALID_LISTING_DETAILS,
            message: 'Cannot update car details for a non-car listing',
          });
        }

        const { parts, ...carRest } = dto.carDetail;
        const carData = this.pickCarDetailFields(carRest);

        if (Object.keys(carData).length > 0) {
          await tx.carDetail.update({
            where: { listingId: listing.id },
            data: carData,
          });
        }

        if (parts !== undefined) {
          await tx.carPart.deleteMany({
            where: { carDetailId: existingCar.id },
          });
          if (parts.length > 0) {
            await tx.carPart.createMany({
              data: parts.map((part) => ({
                carDetailId: existingCar.id,
                partName: part.partName,
                condition: part.condition,
                notes: part.notes,
              })),
            });
          }
        }
      }

      if (detailType === CategoryType.real_estate && dto.realEstateDetail) {
        const existingRe = await tx.realEstateDetail.findUnique({
          where: { listingId: listing.id },
          select: { id: true },
        });
        if (!existingRe) {
          throw new BadRequestException({
            code: ErrorCode.INVALID_LISTING_DETAILS,
            message:
              'Cannot update real estate details for a non-real-estate listing',
          });
        }

        const reData = this.pickRealEstateDetailFields(dto.realEstateDetail);
        if (Object.keys(reData).length > 0) {
          await tx.realEstateDetail.update({
            where: { listingId: listing.id },
            data: reData,
          });
        }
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
    });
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

      const carDetail = await tx.carDetail.findUnique({
        where: { listingId: listing.id },
        select: { id: true },
      });

      if (carDetail) {
        await tx.carPart.deleteMany({ where: { carDetailId: carDetail.id } });
        await tx.carDetail.delete({ where: { listingId: listing.id } });
      }

      await tx.realEstateDetail.deleteMany({
        where: { listingId: listing.id },
      });

      await tx.listingImage.deleteMany({ where: { listingId: listing.id } });

      await tx.listing.delete({ where: { id: listing.id } });
    });

    if (imageUrls.length > 0) {
      await Promise.allSettled(
        imageUrls.map((url) =>
          this.storageService.deleteImage(url).catch((err: unknown) => {
            this.logger.warn(
              `Failed to delete image from Supabase: ${url} | ${err instanceof Error ? err.message : String(err)}`,
            );
          }),
        ),
      );
    }

    return {
      message: 'Listing and associated images deleted successfully',
    };
  }
}
