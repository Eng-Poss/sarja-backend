import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import {
  Category,
  CategoryType,
  Currency,
  Listing,
  ListingStatus,
  Prisma,
  UserRole,
} from '@prisma/client';
import { JwtPayload } from 'src/auth/types/jwt-payload.type';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { validateImageBuffer } from 'src/common/utils/image-validation.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';
import { CreateListingDto } from './dto/create-listing.dto';
import { GetAdminCarListingsDto } from './dto/get-admin-car.dto';
import { GetAdminListingsDto } from './dto/get-admin-listing.dto';
import { GetAdminRealEstateListingsDto } from './dto/get-admin-real-estate.dto';
import { GetListingsDto } from './dto/get-listing.dto';
import { GetPublicCarDto } from './dto/get-public-car.dto';
import { GetPublicRealEstateDto } from './dto/get-public-real-estate.dto';
import { UpdateListingDto } from './dto/update-listing.dto';
import { ListingStatusHelper } from './helpers/listing-status.helper';
import { ListingTransactionHelper } from './helpers/listing-transaction.helper';
import { ListingValidationHelper } from './helpers/listing-validation.helper';

type FormattableListing = Listing & {
  images?: Array<{ imageUrl: string }>;
  thumbnail?: string | null;
  [key: string]: unknown;
};

type PublicListingsQuery = Partial<GetListingsDto> & {
  categoryType?: CategoryType;
  Currency?: string;
};

@Injectable()
export class ListingService {
  private readonly logger = new Logger(ListingService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly validationHelper: ListingValidationHelper,
    private readonly transactionHelper: ListingTransactionHelper,
    private readonly statusHelper: ListingStatusHelper,
    private readonly storageService: SupabaseStorageService,
  ) {}

  async createListingWithImages(
    userId: string,
    dto: CreateListingDto,
    files?: Express.Multer.File[],
  ) {
    const fileList = files ?? [];
    if (fileList.length > 20) {
      throw new BadRequestException({
        code: ErrorCode.MAX_IMAGES_REACHED,
        message: 'Maximum number of images is 20',
      });
    }

    for (const file of fileList) {
      validateImageBuffer(file);
    }

    await this.validationHelper.validateUser(userId);
    this.validationHelper.validatePriceStructure(dto);
    const detailType = this.validationHelper.validateDetailType(dto);

    if (detailType === CategoryType.car && dto.carDetail) {
      await this.validationHelper.validateCarBrandAndModel(
        dto.carDetail.brandId,
        dto.carDetail.modelId,
      );
      await this.validationHelper.validateLocation(
        dto.carDetail.governorateId,
        dto.carDetail.districtId,
        dto.carDetail.villageId,
      );
    }

    const category = await this.validationHelper.validateCategory(
      dto.categoryId,
      detailType,
    );

    if (detailType === CategoryType.real_estate && dto.realEstateDetail) {
      await this.validationHelper.validateSubCategory(
        category,
        dto.realEstateDetail.subCategoryId,
      );
      await this.validationHelper.validateOwnershipStatus(
        dto.realEstateDetail.ownershipId,
      );
      await this.validationHelper.validateLocation(
        dto.realEstateDetail.governorateId,
        dto.realEstateDetail.districtId,
        dto.realEstateDetail.villageId,
      );
    }

    const uploadedUrls: string[] = [];
    try {
      for (const file of fileList) {
        const imageUrl = await this.storageService.uploadImage(file);
        uploadedUrls.push(imageUrl);
      }

      const result = await this.transactionHelper.createListingTransaction(
        userId,
        dto,
        category,
        detailType,
        uploadedUrls,
      );

      return {
        message: fileList.length
          ? 'Listing and images created successfully'
          : 'Listing created successfully',
        data: result.data,
      };
    } catch (error) {
      if (uploadedUrls.length > 0) {
        await Promise.allSettled(
          uploadedUrls.map((url) =>
            this.storageService.deleteImage(url).catch((err: unknown) => {
              this.logger.warn(
                `Rollback image delete failed for ${url}: ${err instanceof Error ? err.message : String(err)}`,
              );
            }),
          ),
        );
      }
      throw error;
    }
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
      throw new ForbiddenException({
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
      await this.validationHelper.validateLocation(
        dto.carDetail.governorateId,
        dto.carDetail.districtId,
        dto.carDetail.villageId,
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

    if (detailType === CategoryType.real_estate && dto.realEstateDetail) {
      await this.validationHelper.validateOwnershipStatus(
        dto.realEstateDetail.ownershipId,
      );
      await this.validationHelper.validateLocation(
        dto.realEstateDetail.governorateId,
        dto.realEstateDetail.districtId,
        dto.realEstateDetail.villageId,
      );
    }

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
      throw new ForbiddenException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'You are not allowed to delete this listing',
      });
    }

    return this.transactionHelper.deleteListingTransaction(listing);
  }

  async getAdminListingsByType(
    type: 'real_estate' | 'car',
    query: GetAdminCarListingsDto | GetAdminRealEstateListingsDto,
  ) {
    const where: Prisma.ListingWhereInput = {
      category: { type },
    };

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
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
      ];
    }

    if (type === 'car') {
      const carQuery = query as GetAdminCarListingsDto;
      const carWhere: Prisma.CarDetailWhereInput = {
        ...(carQuery.company && {
          company: { contains: carQuery.company, mode: 'insensitive' },
        }),
        ...(carQuery.model && {
          model: { contains: carQuery.model, mode: 'insensitive' },
        }),
        ...((carQuery.minYear !== undefined ||
          carQuery.maxYear !== undefined) && {
          year: {
            ...(carQuery.minYear !== undefined && {
              gte: Number(carQuery.minYear),
            }),
            ...(carQuery.maxYear !== undefined && {
              lte: Number(carQuery.maxYear),
            }),
          },
        }),
        ...(carQuery.transmission && { transmission: carQuery.transmission }),
        ...(carQuery.mechanicalCondition && {
          mechanicalCondition: carQuery.mechanicalCondition,
        }),
        ...(carQuery.registrationType && {
          registrationType: carQuery.registrationType,
        }),
        ...(carQuery.fuelType && { fuelType: carQuery.fuelType }),
      };

      if (Object.keys(carWhere).length > 0) {
        where.carDetail = carWhere;
      }
    } else {
      const reQuery = query as GetAdminRealEstateListingsDto;
      const reAnd: Prisma.RealEstateDetailWhereInput[] = [];

      if (reQuery.ownershipId) {
        reAnd.push({ ownershipId: reQuery.ownershipId });
      }
      if (reQuery.rooms !== undefined) {
        reAnd.push({ rooms: Number(reQuery.rooms) });
      }
      if (reQuery.minArea !== undefined || reQuery.maxArea !== undefined) {
        reAnd.push({
          OR: [
            {
              areaResidential: {
                ...(reQuery.minArea !== undefined && {
                  gte: Number(reQuery.minArea),
                }),
                ...(reQuery.maxArea !== undefined && {
                  lte: Number(reQuery.maxArea),
                }),
              },
            },
            {
              areaLand: {
                ...(reQuery.minArea !== undefined && {
                  gte: Number(reQuery.minArea),
                }),
                ...(reQuery.maxArea !== undefined && {
                  lte: Number(reQuery.maxArea),
                }),
              },
            },
          ],
        });
      }

      if (reQuery.region) {
        const [matchingGovs, matchingDistricts] = await Promise.all([
          this.prisma.governorate.findMany({
            where: { name: { contains: reQuery.region, mode: 'insensitive' } },
            select: { id: true },
          }),
          this.prisma.district.findMany({
            where: { name: { contains: reQuery.region, mode: 'insensitive' } },
            select: { id: true },
          }),
        ]);
        const regionOr: Prisma.RealEstateDetailWhereInput[] = [
          { street: { contains: reQuery.region, mode: 'insensitive' } },
          { landmark: { contains: reQuery.region, mode: 'insensitive' } },
        ];
        if (matchingGovs.length > 0) {
          regionOr.push({
            governorateId: { in: matchingGovs.map((g) => g.id) },
          });
        }
        if (matchingDistricts.length > 0) {
          regionOr.push({
            districtId: { in: matchingDistricts.map((d) => d.id) },
          });
        }
        reAnd.push({ OR: regionOr });
      }

      if (reQuery.village) {
        const matchingVillages = await this.prisma.village.findMany({
          where: { name: { contains: reQuery.village, mode: 'insensitive' } },
          select: { id: true },
        });
        const villageOr: Prisma.RealEstateDetailWhereInput[] = [
          { street: { contains: reQuery.village, mode: 'insensitive' } },
          { landmark: { contains: reQuery.village, mode: 'insensitive' } },
        ];
        if (matchingVillages.length > 0) {
          villageOr.push({
            villageId: { in: matchingVillages.map((v) => v.id) },
          });
        }
        reAnd.push({ OR: villageOr });
      }

      if (reAnd.length > 0) {
        where.realEstateDetail = { AND: reAnd };
      }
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
          orderBy: { orderIndex: 'asc' },
          take: 1,
        },
        ...(type === 'car'
          ? { carDetail: { include: { parts: true } } }
          : { realEstateDetail: true }),
      },
      orderBy: { createdAt: 'desc' },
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
      categoryType: CategoryType.real_estate,
    });
  }

  async getCarListings(query: GetPublicCarDto) {
    return this.getAllListings({
      ...query,
      categoryType: CategoryType.car,
    });
  }

  async getMyListings(userId: string) {
    const listings = await this.prisma.listing.findMany({
      where: { userId },
      include: {
        images: {
          orderBy: { orderIndex: 'asc' },
        },
        carDetail: true,
        realEstateDetail: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'User listings fetched successfully',
      data: {
        listings: listings.map((listing) =>
          this.formatListingResponse(listing),
        ),
      },
    };
  }

  async getListingById(id: string, currentUser?: JwtPayload) {
    const listing = await this.prisma.listing.findUnique({
      where: { id },
      include: {
        images: {
          orderBy: { orderIndex: 'asc' },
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

    const isOwnerOrAdmin =
      currentUser?.role === UserRole.admin ||
      (currentUser?.sub !== undefined && currentUser.sub === listing?.userId);

    if (
      !listing ||
      (listing.status !== ListingStatus.approved && !isOwnerOrAdmin)
    ) {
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

  async getAllListings(dto: PublicListingsQuery) {
    const where: Prisma.ListingWhereInput = {
      status: ListingStatus.approved,
    };

    if (dto.categoryType) {
      where.category = {
        type: dto.categoryType,
      };
    }

    const locationFilter = {
      ...(dto.governorateId !== undefined && {
        governorateId: Number(dto.governorateId),
      }),
      ...(dto.districtId !== undefined && {
        districtId: Number(dto.districtId),
      }),
      ...(dto.villageId !== undefined && { villageId: Number(dto.villageId) }),
    };
    const hasLocationFilter = Object.keys(locationFilter).length > 0;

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
      (dto.categoryType === CategoryType.real_estate && hasLocationFilter)
    ) {
      where.realEstateDetail = {
        ...(dto.subCategoryId && { subCategoryId: dto.subCategoryId }),
        ...(dto.ownershipId && { ownershipId: dto.ownershipId }),
        ...(dto.rooms !== undefined && { rooms: Number(dto.rooms) }),
        ...(dto.floorNumber !== undefined && {
          floorNumber: Number(dto.floorNumber),
        }),
        ...(dto.totalFloors !== undefined && {
          totalFloors: Number(dto.totalFloors),
        }),
        ...locationFilter,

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
      (dto.categoryType === CategoryType.car && hasLocationFilter)
    ) {
      where.carDetail = {
        ...(dto.brandId && { brandId: dto.brandId }),
        ...(dto.modelId && { modelId: dto.modelId }),
        ...(dto.company &&
          !dto.brandId && {
            company: { contains: dto.company, mode: 'insensitive' },
          }),
        ...(dto.model &&
          !dto.modelId && {
            model: { contains: dto.model, mode: 'insensitive' },
          }),
        ...((dto.minYear !== undefined || dto.maxYear !== undefined) && {
          year: {
            ...(dto.minYear !== undefined && { gte: Number(dto.minYear) }),
            ...(dto.maxYear !== undefined && { lte: Number(dto.maxYear) }),
          },
        }),
        ...(dto.transmission && { transmission: dto.transmission }),
        ...(dto.bodyType && { bodyType: dto.bodyType }),
        ...(dto.carClass &&
          !dto.bodyType && {
            carClass: { contains: dto.carClass, mode: 'insensitive' },
          }),
        ...(dto.mechanicalCondition && {
          mechanicalCondition: dto.mechanicalCondition,
        }),
        ...(dto.registrationType && { registrationType: dto.registrationType }),
        ...(dto.fuelType && { fuelType: dto.fuelType }),
        ...locationFilter,
      };
    }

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

    if (dto.categoryId) {
      where.categoryId = dto.categoryId;
    }

    if (dto.listingType) {
      where.listingType = dto.listingType;
    }

    if (dto.isFeatured !== undefined) {
      where.isFeatured = dto.isFeatured === 'true';
    }

    const rawCurrency = dto.currency || dto.Currency;
    if (rawCurrency) {
      const lower = String(rawCurrency).trim().toLowerCase();
      where.currency =
        lower === 'lira' || lower === 'syp' ? Currency.lira : Currency.Dollar;
    }

    if (dto.minPrice !== undefined || dto.maxPrice !== undefined) {
      where.priceValue = {
        ...(dto.minPrice !== undefined && { gte: Number(dto.minPrice) }),
        ...(dto.maxPrice !== undefined && { lte: Number(dto.maxPrice) }),
      };
    }

    if (dto.search) {
      where.OR = [
        { title: { contains: dto.search, mode: 'insensitive' } },
        { description: { contains: dto.search, mode: 'insensitive' } },
      ];
    }

    const page = Math.max(Number(dto.page) || 1, 1);
    const limit = Math.min(Math.max(Number(dto.limit) || 10, 1), 100);
    const skip = (page - 1) * limit;

    const [listings, total] = await this.prisma.$transaction(
      [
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
              select: {
                id: true,
                firstName: true,
                lastName: true,
                phone: true,
                location: true,
              },
            },
          },
        }),
        this.prisma.listing.count({ where }),
      ],
      {
        maxWait: 15000,
        timeout: 15000,
      },
    );

    const listingsWithThumbnail = listings.map((listing) =>
      this.addThumbnail(listing),
    );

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

  async approveListing(id: string, _userId?: string) {
    void _userId;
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
        { title: { contains: query.search, mode: 'insensitive' } },
        { description: { contains: query.search, mode: 'insensitive' } },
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
          orderBy: { orderIndex: 'asc' },
          take: 1,
        },
        carDetail: {
          include: { parts: true },
        },
        realEstateDetail: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return {
      message: 'Listings fetched successfully',
      data: {
        listings: listings.map((listing) => this.addThumbnail(listing)),
      },
    };
  }

  private formatListingResponse(listing: FormattableListing) {
    const {
      images,
      priceValue,
      currency,
      officeId: _officeId,
      ...restOfListing
    } = listing;
    void _officeId;

    const safePriceValue =
      priceValue !== undefined && priceValue !== null
        ? Number(priceValue.toString())
        : 0;

    return {
      ...restOfListing,
      price: {
        Currency: currency || Currency.Dollar,
        Value: safePriceValue,
      },
      thumbnail: images?.[0]?.imageUrl || listing.thumbnail || null,
    };
  }

  private addThumbnail(listing: FormattableListing) {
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

  async adminUpdateListing(
    id: string,
    _adminId: string,
    dto: UpdateListingDto,
  ) {
    void _adminId;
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
        code: ErrorCode.INVALID_LISTING_STATUS,
        message: 'Cannot edit an archived listing. Restore it first.',
      });
    }

    const detailType = this.validationHelper.validateUpdateDetailType(dto);

    if (detailType === CategoryType.car && dto.carDetail) {
      await this.validationHelper.validateCarBrandAndModel(
        dto.carDetail.brandId,
        dto.carDetail.modelId,
      );
      await this.validationHelper.validateLocation(
        dto.carDetail.governorateId,
        dto.carDetail.districtId,
        dto.carDetail.villageId,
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

    if (detailType === CategoryType.real_estate && dto.realEstateDetail) {
      await this.validationHelper.validateOwnershipStatus(
        dto.realEstateDetail.ownershipId,
      );
      await this.validationHelper.validateLocation(
        dto.realEstateDetail.governorateId,
        dto.realEstateDetail.districtId,
        dto.realEstateDetail.villageId,
      );
    }

    return this.transactionHelper.updateListingTransaction(
      listing,
      dto,
      category,
      detailType,
      false,
    );
  }
}
