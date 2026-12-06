import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Category, CategoryType, ListingStatus } from '@prisma/client';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { PrismaService } from 'src/prisma/prisma.service';
import { CreateListingDto } from '../dto/create-listing.dto';
import { UpdateListingDto } from '../dto/update-listing.dto';

@Injectable()
export class ListingValidationHelper {
  constructor(private readonly prisma: PrismaService) {}

  public async validateUser(userId: string) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: userId,
      },
    });
    if (!user) {
      throw new NotFoundException({
        code: ErrorCode.USER_NOT_FOUND,
        message: 'User not found',
      });
    }
    if (user.status !== 'active') {
      throw new BadRequestException({
        code: ErrorCode.USER_NOT_ACTIVE,
        message: 'User account is not active',
      });
    }
    return user;
  }
  public validateDetailType(dto: CreateListingDto): CategoryType {
    const hasCar = !!dto.carDetail;
    const hasRealEstate = !!dto.realEstateDetail;

    if (hasCar && hasRealEstate) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_DETAILS,
        message: 'Listing cannot contain car and real estate details together',
      });
    }
    if (!hasCar && !hasRealEstate) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_DETAILS,
        message: 'Listing requires car or real estate details',
      });
    }
    return hasCar ? CategoryType.car : CategoryType.real_estate;
  }

  public validatePriceStructure(dto: CreateListingDto) {
    if (!dto.price) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Price is required',
      });
    }

    const curr = dto.price.Currency || (dto.price as any).currency;
    const val =
      dto.price.Value !== undefined
        ? dto.price.Value
        : (dto.price as any).value;

    if (!curr) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Price Currency is required',
      });
    }

    const validCurrencies = [
      'Dollar',
      'dollar',
      'lira',
      'Lira',
      'USD',
      'SYP',
    ];
    if (!validCurrencies.includes(String(curr).trim())) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Price Currency must be Dollar or lira',
      });
    }

    if (
      val === undefined ||
      val === null ||
      isNaN(Number(val)) ||
      Number(val) < 0
    ) {
      throw new BadRequestException({
        code: ErrorCode.VALIDATION_ERROR,
        message: 'Price Value must be a positive number',
      });
    }
  }
  public async validateCategory(
    categoryId: string,
    detailType: CategoryType,
  ): Promise<Category> {
    const category = await this.prisma.category.findUnique({
      where: {
        id: categoryId,
      },
    });
    if (!category) {
      throw new NotFoundException({
        code: ErrorCode.CATEGORY_NOT_FOUND,
        message: 'Category not found',
      });
    }
    if (category.type !== detailType) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_CATEGORY_TYPE,
        message: 'Selected category does not match listing type',
      });
    }
    return category;
  }
  public async validateSubCategory(category: Category, subCategoryId?: string) {
    if (!subCategoryId) {
      return;
    }

    const subCategory = await this.prisma.category.findUnique({
      where: {
        id: subCategoryId,
      },
      include: {
        parent: true, 
      },
    });

    if (!subCategory) {
      throw new NotFoundException({
        code: ErrorCode.CATEGORY_NOT_FOUND,
        message: 'Sub category not found',
      });
    }

    const isDirectChild = subCategory.parentId === category.id;

    const isGrandChild =
      subCategory.parent && subCategory.parent.parentId === category.id;

    if (!isDirectChild && !isGrandChild) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_SUBCATEGORY,
        message: 'Sub category does not belong to the selected main category',
      });
    }

    return subCategory;
  }
  public validateListingStatus(
    currentStatus: ListingStatus,
    expectedStatus: ListingStatus,
  ) {
    if (currentStatus !== expectedStatus) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_STATUS,
        message: `Listing status must be ${expectedStatus}`,
      });
    }
  }
  public validateEditableStatus(status: ListingStatus): void {
    const editableStatuses: ListingStatus[] = [
      ListingStatus.approved,
      ListingStatus.rejected,
    ];
    if (!editableStatuses.includes(status)) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_STATUS,
        message: 'Listing cannot be edited in its current status',
      });
    }
  }

  public validateUpdateDetailType(dto: UpdateListingDto): CategoryType | null {
    const hasCar = dto.carDetail !== undefined;
    const hasRealEstate = dto.realEstateDetail !== undefined;

    if (hasCar && hasRealEstate) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_DETAILS,
        message: 'Listing cannot contain car and real estate details together',
      });
    }

    if (!hasCar && !hasRealEstate) {
      return null;
    }

    return hasCar ? CategoryType.car : CategoryType.real_estate;
  }

  public async validateOwnershipStatus(ownershipId?: string) {
    if (!ownershipId) {
      return;
    }

    const ownership = await this.prisma.ownershipStatus.findUnique({
      where: {
        id: ownershipId,
      },
    });

    if (!ownership) {
      throw new NotFoundException({
        code: ErrorCode.OWNERSHIP_STATUS_NOT_FOUND,
        message: 'Ownership status not found',
      });
    }

    return ownership;
  }
  public async validateCarBrandAndModel(brandId?: string, modelId?: string) {
    if (brandId) {
      const brand = await this.prisma.carBrand.findUnique({
        where: { id: brandId },
      });
      if (!brand) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_CAR_MODEL,
          message: 'Invalid car brand ID',
        });
      }
    }
    if (!modelId) return;
    const model = await this.prisma.carModel.findUnique({
      where: { id: modelId },
    });
    if (!model) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_CAR_MODEL,
        message: 'Invalid car model ID',
      });
    }
    if (brandId && model.brandId !== brandId) {
      throw new BadRequestException({
        code: ErrorCode.BRAND_MODEL_MISMATCH,
        message: 'The selected model does not belong to the selected brand',
      });
    }
  }
  public async validateLocation(
    governorateId?: number,
    districtId?: number,
    villageId?: number,
  ) {
    if (governorateId !== undefined) {
      const gov = await this.prisma.governorate.findUnique({
        where: { id: governorateId },
      });
      if (!gov) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_LOCATION,
          message: 'Invalid governorateId',
        });
      }
    }
    if (districtId !== undefined) {
      const dist = await this.prisma.district.findUnique({
        where: { id: districtId },
      });
      if (!dist) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_LOCATION,
          message: 'Invalid districtId',
        });
      }
      if (governorateId !== undefined && dist.governorateId !== governorateId) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_LOCATION,
          message: 'District does not belong to the selected governorate',
        });
      }
    }
    if (villageId !== undefined) {
      const village = await this.prisma.village.findUnique({
        where: { id: villageId },
      });
      if (!village) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_LOCATION,
          message: 'Invalid villageId',
        });
      }
      if (districtId !== undefined && village.districtId !== districtId) {
        throw new BadRequestException({
          code: ErrorCode.INVALID_LOCATION,
          message: 'Village does not belong to the selected district',
        });
      }
    }
  }
}
