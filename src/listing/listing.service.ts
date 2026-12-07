import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { Category, CategoryType, Currency, ListingStatus, Prisma } from '@prisma/client';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { UpdateListingDto } from './dto/update-listing.dto';
import { ListingTransactionHelper } from './helpers/listing-transaction.helper';
import { ListingValidationHelper } from './helpers/listing-validation.helper';
import { GetListingsDto } from './dto/get-listing.dto';
import { ListingStatusHelper } from './helpers/listing-status.helper';
import { GetAdminListingsDto } from './dto/get-admin-listing.dto';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { GetPublicRealEstateDto } from './dto/get-public-real-estate.dto';
import { GetPublicCarDto } from './dto/get-public-car.dto';

@Injectable()
export class ListingService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly validationHelper: ListingValidationHelper,
    private readonly transactionHelper: ListingTransactionHelper,
    private readonly statusHelper: ListingStatusHelper,
    private readonly storageService: SupabaseStorageService,
  ) {}

  // async createListing(
  //     userId: string,
  //     dto: CreateListingDto,

  // ){
  //     await this.validationHelper.validateUser(userId);
  //     const detailType = this.validationHelper.validateDetailType(dto);
  //     const category = await this.validationHelper.validateCategory(dto.categoryId, detailType);
  //     if(detailType === CategoryType.real_estate){
  //         await this.validationHelper.validateSubCategory(category,dto.realEstateDetail?.subCategoryId,);
  //     }
  //     await this.validationHelper.validateOwnershipStatus(
  //         dto.realEstateDetail?.ownershipId,
  //     );
  //     return this.transactionHelper.createListingTransaction(userId,dto,category,detailType);
  // }

  async createListingWithImages(
    userId: string,
    dto: CreateListingDto,
    files?: Express.Multer.File[],
  ) {
    await this.validationHelper.validateUser(userId);
    this.validationHelper.validatePriceStructure(dto);
    const detailType = this.validationHelper.validateDetailType(dto);
    if (detailType === CategoryType.car && dto.carDetail) {
      await this.validationHelper.validateCarBrandAndModel(
        dto.carDetail.brandId,
        dto.carDetail.modelId,
      );
    }
    const category = await this.validationHelper.validateCategory(
      dto.categoryId,
      detailType,
    );

    if (detailType === CategoryType.real_estate) {
      await this.validationHelper.validateSubCategory(
        category,
        dto.realEstateDetail?.subCategoryId,
      );
    }
    await this.validationHelper.validateOwnershipStatus(
      dto.realEstateDetail?.ownershipId,
    );

    const result = await this.transactionHelper.createListingTransaction(
      userId,
      dto,
      category,
      detailType,
    );
    const listingId = result.data.listing.id;

    if (files && files.length > 0) {
      if (files.length > 20) {
        throw new BadRequestException({
          code: ErrorCode.MAX_IMAGES_REACHED,
          message: 'Maximum number of images is 20',
        });
      }

      const uploadedImagesData = await Promise.all(
        files.map(async (file, index) => {
          const imageUrl = await this.storageService.uploadImage(file);
          return {
            listingId,
            imageUrl,
            orderIndex: index,
          };
        }),
      );

      await this.prisma.listingImage.createMany({
        data: uploadedImagesData,
      });
    }

    return {
      message: files?.length
        ? 'Listing and images created successfully'
        : 'Listing created successfully',
      data: result.data,
    };
  }

  async updateListing(id: string, userId: string, dto: UpdateListingDto) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    if (listing.userId !== userId) {
      throw new BadRequestException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'You are not allowed to edit this listing',
      });
    }

    this.validationHelper.validateEditableStatus(listing.status);

    const detailType = this.validationHelper.validateUpdateDetailType(dto);

    if (detailType === CategoryType.car && dto.carDetail) {
      await this.validationHelper.validateCarBrandAndModel(
        dto.carDetail.brandId,
        dto.carDetail.modelId,
      );
    }

    let category: Category | null = null;

    if (detailType && dto.categoryId) {
      category = await this.validationHelper.validateCategory(
        dto.categoryId,
        detailType,
      );

      if (detailType === CategoryType.real_estate) {
        await this.validationHelper.validateSubCategory(
          category,
          dto.realEstateDetail?.subCategoryId,
        );
      }
    }
    await this.validationHelper.validateOwnershipStatus(
      dto.realEstateDetail?.ownershipId,
    );

    return this.transactionHelper.updateListingTransaction(
      listing,
      dto,
      category,
      detailType,
      true,
    );
  }

  async deleteListing(id: string, userId: string) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    if (listing.userId !== userId) {
      throw new BadRequestException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'You are not allowed to delete this listing',
      });
    }

    return this.transactionHelper.deleteListingTransaction(listing);
  }
  async getAdminListingsByType(type: 'real_estate' | 'car', query: any) {
    const where: Prisma.ListingWhereInput = {
      category: {
        type,
      },
    };

    if (query.status) {
      where.status = query.status;
    }

    if (query.isFeatured !== undefined) {
      where.isFeatured =
        query.isFeatured === 'true' || query.isFeatured === true;
    }

    if (query.isReserved !== undefined) {
      where.isReserved =
        query.isReserved === 'true' || query.isReserved === true;
    }

    if (query.search) {
      where.OR = [
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    const listings = await this.prisma.listing.findMany({
      where,
      include: {
        category: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
          },
        },
        images: {
          orderBy: {
            orderIndex: 'asc',
          },
          take: 1,
        },
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'Listings fetched successfully',
      data: {
        listings: listings.map((listing) => this.addThumbnail(listing)),
      },
    };
  }
  async getRealEstateListings(query: GetPublicRealEstateDto) {
    return this.getAllListings({
      ...query,
      categoryType: 'real_estate',
    } as any);
  }

  async getCarListings(query: GetPublicCarDto) {
    return this.getAllListings({
      ...query,
      categoryType: 'car',
    } as any);
  }

  async getMyListings(userId: string) {
    const listings = await this.prisma.listing.findMany({
      where: {
        userId,
      },
      include: {
        images: {
          orderBy: {
            orderIndex: 'asc',
          },
        },
        carDetail: true,
        realEstateDetail: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'User listings fetched successfully',
      data: {
        listings: listings.map((listing) => this.formatListingResponse(listing)),
      },
    };
  }
  async getListingById(id: string) {
    const listing = await this.prisma.listing.findUnique({
      where: {
        id,
      },
      include: {
        images: {
          orderBy: {
            orderIndex: 'asc',
          },
        },
        category: true,
        user: {
          select: {
            id: true,
            firstName: true,
            lastName: true,
            phone: true,
            location: true,
          },
        },
        carDetail: true,
        realEstateDetail: true,
      },
    });

    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    return {
      data: {
        listing: this.formatListingResponse(listing),
      },
    };
  }
  async getAllListings(dto: any) {
    const where: Prisma.ListingWhereInput = {};

    // 1. الحالة: نعرض فقط الإعلانات المقبولة للعامة
    where.status = ListingStatus.approved;

    // 2. نوع التصنيف (سيارة أو عقار)
    if (dto.categoryType) {
      where.category = {
        type: dto.categoryType as 'car' | 'real_estate',
      };
    }

    const locationFilter = {
      ...(dto.governorateId !== undefined && { governorateId: Number(dto.governorateId) }),
      ...(dto.districtId !== undefined && { districtId: Number(dto.districtId) }),
      ...(dto.villageId !== undefined && { villageId: Number(dto.villageId) }),
    };
    const hasLocationFilter = Object.keys(locationFilter).length > 0;

    // =====================================================
    // 3. فلاتر العقارات (حسب الوثيقة 9.2)
    // =====================================================
    const hasRealEstateSpecificFilter = Boolean(
      dto.ownershipId ||
        dto.minArea !== undefined ||
        dto.maxArea !== undefined ||
        dto.rooms !== undefined ||
        dto.floorNumber !== undefined ||
        dto.totalFloors !== undefined ||
        dto.subCategoryId,
    );

    if (
      hasRealEstateSpecificFilter ||
      (dto.categoryType === 'real_estate' && hasLocationFilter)
    ) {
      where.realEstateDetail = {
        ...(dto.subCategoryId && { subCategoryId: dto.subCategoryId }),
        ...(dto.ownershipId && { ownershipId: dto.ownershipId }),
        ...(dto.rooms !== undefined && { rooms: Number(dto.rooms) }),
        ...(dto.floorNumber !== undefined && { floorNumber: Number(dto.floorNumber) }),
        ...(dto.totalFloors !== undefined && { totalFloors: Number(dto.totalFloors) }),
        ...locationFilter,

        // البحث في مساحة السكن OR مساحة الأرض
        ...((dto.minArea !== undefined || dto.maxArea !== undefined) && {
          OR: [
            {
              areaResidential: {
                ...(dto.minArea !== undefined && { gte: Number(dto.minArea) }),
                ...(dto.maxArea !== undefined && { lte: Number(dto.maxArea) }),
              },
            },
            {
              areaLand: {
                ...(dto.minArea !== undefined && { gte: Number(dto.minArea) }),
                ...(dto.maxArea !== undefined && { lte: Number(dto.maxArea) }),
              },
            },
          ],
        }),
      };
    }

    // =====================================================
    // 4. فلاتر السيارات (حسب الوثيقة 9.3)
    // =====================================================
    const hasCarSpecificFilter = Boolean(
      dto.company ||
        dto.model ||
        dto.brandId ||
        dto.modelId ||
        dto.bodyType ||
        dto.minYear !== undefined ||
        dto.maxYear !== undefined ||
        dto.transmission ||
        dto.carClass ||
        dto.mechanicalCondition ||
        dto.registrationType ||
        dto.fuelType,
    );

    if (
      hasCarSpecificFilter ||
      (dto.categoryType === 'car' && hasLocationFilter)
    ) {
      where.carDetail = {
        ...(dto.brandId && { brandId: dto.brandId }),
        ...(dto.modelId && { modelId: dto.modelId }),
        ...(dto.company && !dto.brandId && { company: { contains: dto.company, mode: 'insensitive' } }),
        ...(dto.model && !dto.modelId && { model: { contains: dto.model, mode: 'insensitive' } }),
        ...((dto.minYear !== undefined || dto.maxYear !== undefined) && {
          year: {
            ...(dto.minYear !== undefined && { gte: Number(dto.minYear) }),
            ...(dto.maxYear !== undefined && { lte: Number(dto.maxYear) }),
          },
        }),
        ...(dto.transmission && { transmission: dto.transmission }),
        ...(dto.bodyType && { bodyType: dto.bodyType }),
        ...(dto.carClass && !dto.bodyType && { carClass: { contains: dto.carClass, mode: 'insensitive' } }),
        ...(dto.mechanicalCondition && { mechanicalCondition: dto.mechanicalCondition }),
        ...(dto.registrationType && { registrationType: dto.registrationType }),
        ...(dto.fuelType && { fuelType: dto.fuelType }),
        ...locationFilter,
      };
    }

    // Apply shared location filter on GET /listings when categoryType is omitted
    if (
      hasLocationFilter &&
      !dto.categoryType &&
      !hasRealEstateSpecificFilter &&
      !hasCarSpecificFilter
    ) {
      where.AND = [
        ...(Array.isArray(where.AND) ? where.AND : []),
        {
          OR: [
            { realEstateDetail: locationFilter },
            { carDetail: locationFilter },
          ],
        },
      ];
    }

    // =====================================================
    // 5. الفلاتر العامة (تنطبق على العقارات والسيارات)
    // =====================================================
    if (dto.categoryId) {
      where.categoryId = dto.categoryId;
    }

    if (dto.listingType) {
      where.listingType = dto.listingType; // (sale, rent, investment)
    }

    if (dto.isFeatured !== undefined) {
      where.isFeatured = dto.isFeatured === 'true' || dto.isFeatured === true;
    }

    const rawCurrency = dto.currency || dto.Currency;
    if (rawCurrency) {
      const lower = String(rawCurrency).trim().toLowerCase();
      where.currency =
        lower === 'lira' || lower === 'syp'
          ? Currency.lira
          : Currency.Dollar;
    }

    if (dto.minPrice || dto.maxPrice) {
      where.priceValue = {
        ...(dto.minPrice && { gte: Number(dto.minPrice) }),
        ...(dto.maxPrice && { lte: Number(dto.maxPrice) }),
      };
    }

    if (dto.search) {
      where.OR = [
        { title: { contains: dto.search, mode: 'insensitive' } },
        { description: { contains: dto.search, mode: 'insensitive' } },
      ];
    }

    // =====================================================
    // 6. تنفيذ الاستعلام مع Pagination
    // =====================================================
    const page = Number(dto.page) || 1;
    const limit = Number(dto.limit) || 10;
    const skip = (page - 1) * limit;

    const [listings, total] = await this.prisma.$transaction([
      this.prisma.listing.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: {
          images: { orderBy: { orderIndex: 'asc' }, take: 1 },
          category: true,
          carDetail: { include: { parts: true } },
          realEstateDetail: true,
          user: {
            select: { id: true, firstName: true, lastName: true, phone: true, location: true },
          },
        },
      }),
      this.prisma.listing.count({ where }),
    ],
    {
      maxWait: 15000,
      timeout: 15000
    }
  );

    const listingsWithThumbnail = listings.map((listing) => this.addThumbnail(listing));

    return {
      data: {
        listings: listingsWithThumbnail,
        pagination: {
          total,
          page,
          limit,
          totalPages: Math.ceil(total / limit),
        },
      },
    };
  }




  async submitListing(id: string, userId: string) {
    return this.statusHelper.submitListing(id, userId);
  }
  async approveListing(id: string, userId: string) {
    return this.statusHelper.approveListing(id);
  }
  async rejectListing(id: string) {
    return this.statusHelper.rejectListing(id);
  }

  async archiveListing(id: string) {
    return this.statusHelper.archiveListing(id);
  }
  async featureListing(id: string) {
    return this.statusHelper.featureListing(id);
  }
  async reserveListing(id: string) {
    return this.statusHelper.reserveListing(id);
  }
  async getAdminListings(query: GetAdminListingsDto) {
    const where: Prisma.ListingWhereInput = {};

    if (query.status) {
      where.status = query.status;
    }

    if (query.isFeatured !== undefined) {
      where.isFeatured = query.isFeatured === 'true';
    }

    if (query.isReserved !== undefined) {
      where.isReserved = query.isReserved === 'true';
    }

    if (query.search) {
      where.OR = [
        {
          title: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
        {
          description: {
            contains: query.search,
            mode: 'insensitive',
          },
        },
      ];
    }

    const listings = await this.prisma.listing.findMany({
      where,
      include: {
        user: {
          select: {
            id: true,
            firstName: true,
            middleName: true,
            lastName: true,
            phone: true,
            location: true,
            role: true,
            status: true,
          },
        },
        category: true,
        images: {
          orderBy: {
            orderIndex: 'asc',
          },
          take: 1,
        },
        carDetail: {
          include: {
            parts: true,
          },
        },
        realEstateDetail: true,
      },
      orderBy: {
        createdAt: 'desc',
      },
    });

    return {
      message: 'Listings fetched successfully',
      data: {
        listings: listings.map((listing) => this.addThumbnail(listing)),
      },
    };
  }

  // private addThumbnail(listing: any) {

  //     return {
  //         ...listing,

  //         thumbnail:
  //             listing.images?.length > 0
  //                 ? [...listing.images]
  //                     .sort(
  //                         (a,b)=>a.orderIndex-b.orderIndex
  //                     )[0]
  //                     .imageUrl
  //                 : null,
  //     };
  // }
  private formatListingResponse(listing: any) {
    if (!listing) return listing;
    
    // ✅ استبعاد صريح ومتعمد لهذه الحقول نهائياً من الرد
    const { 
      images, 
      priceValue, 
      currency, 
      officeId, 
      isNegotiable, 
      priceOnCall, 
      ...restOfListing 
    } = listing;

    const safePriceValue = priceValue 
      ? Number(priceValue.toString()) 
      : 0;

    return {
      ...restOfListing,
      price: {
        Currency: currency || 'Dollar', 
        Value: safePriceValue,
      },
      thumbnail: images?.[0]?.imageUrl || listing.thumbnail || null,
    };
  }
  
  private addThumbnail(listing: any) {
    return this.formatListingResponse(listing);
  }

  async restoreListing(id: string) {
    return this.statusHelper.restoreListing(id);
  }

  async adminDeleteListing(id: string) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    return this.transactionHelper.deleteListingTransaction(listing);
  }

  async adminUpdateListing(id: string, adminId: string, dto: UpdateListingDto) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
    });

    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    if (listing.status === ListingStatus.archived) {
      throw new BadRequestException({
        code: 'INVALID_LISTING_STATUS',
        message: 'Cannot edit an archived listing. Restore it first.',
      });
    }

    const detailType = this.validationHelper.validateUpdateDetailType(dto);

    let category: Category | null = null;

    if (detailType && dto.categoryId) {
      category = await this.validationHelper.validateCategory(
        dto.categoryId,
        detailType,
      );

      if (detailType === CategoryType.real_estate) {
        await this.validationHelper.validateSubCategory(
          category,
          dto.realEstateDetail?.subCategoryId,
        );
      }
    }

    await this.validationHelper.validateOwnershipStatus(
      dto.realEstateDetail?.ownershipId,
    );

    return this.transactionHelper.updateListingTransaction(
      listing,
      dto,
      category,
      detailType,
      false,
    );
  }
}
