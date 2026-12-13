import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  Currency,
  ListingType,
  RegistrationType,
  Transmission,
  MechanicalCondition,
  FuelType,
  CarClass,
  CategoryType,
} from '@prisma/client';
import { Type, Transform } from 'class-transformer';
import { normalizeCurrencyInput } from './currency.transform';
import {
  IsOptional,
  IsInt,
  Min,
  Max,
  IsUUID,
  IsEnum,
  IsNumber,
  IsString,
  IsBooleanString,
} from 'class-validator';

export class GetListingsDto {
  @ApiPropertyOptional({
    example: 1,
    description: 'Page number',
    default: 1,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page = 1;

  @ApiPropertyOptional({
    example: 10,
    description: 'Number of items per page',
    default: 10,
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 10;

  @ApiPropertyOptional({
    example: 'bf2d63dd-4a34-4cb4-a70d-8bbcd1c1c550',
    description: 'Filter by category',
  })
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional({
    enum: ListingType,
    example: ListingType.buy,
  })
  @IsOptional()
  @IsEnum(ListingType)
  listingType?: ListingType;

  @ApiPropertyOptional({
    example: 10000,
    description: 'Minimum price',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minPrice?: number;

  @ApiPropertyOptional({
    example: 50000,
    description: 'Maximum price',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxPrice?: number;

  @ApiPropertyOptional({
    enum: Currency,
    example: Currency.Dollar,
    description: 'Filter by Currency (Dollar or lira)',
  })
  @IsOptional()
  @Transform(
    ({ value, obj }: { value: unknown; obj: Record<string, unknown> }) =>
      normalizeCurrencyInput(value, obj?.Currency),
  )
  @IsEnum(Currency, { message: 'Currency must be either Dollar or lira' })
  currency?: Currency;

  @ApiPropertyOptional({
    example: 'true',
    description: 'Filter negotiable listings',
  })
  @IsOptional()
  @IsBooleanString()
  isNegotiable?: string;

  @ApiPropertyOptional({
    example: 'false',
    description: 'Filter price on call listings',
  })
  @IsOptional()
  @IsBooleanString()
  priceOnCall?: string;

  @ApiPropertyOptional({
    example: 'Toyota',
    description: 'Search by title or description',
  })
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional({
    example: 'true',
    description: 'Filter featured listings',
  })
  @IsOptional()
  @IsBooleanString()
  isFeatured?: string;

  // ==========================
  // Real Estate Filters
  // ==========================

  @ApiPropertyOptional({
    example: '7d2e7c10-2f1d-4f4a-8c91-1f6b2f2e8c21',
    description: 'Real estate sub-category ID',
  })
  @IsOptional()
  @IsUUID()
  subCategoryId?: string;

  @ApiPropertyOptional({
    example: '7d2e7c10-2f1d-4f4a-8c91-1f6b2f2e8c21',
    description: 'Ownership status ID',
  })
  @IsOptional()
  @IsUUID()
  ownershipId?: string;

  @ApiPropertyOptional({
    example: 100,
    description: 'Minimum property area',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minArea?: number;

  @ApiPropertyOptional({
    example: 500,
    description: 'Maximum property area',
  })
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  maxArea?: number;

  @ApiPropertyOptional({ example: 3, description: 'Number of rooms' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rooms?: number;

  @ApiPropertyOptional({ example: 2, description: 'Floor number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  floorNumber?: number;

  @ApiPropertyOptional({ example: 2, description: 'Total building floors' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  totalFloors?: number;

  // ==========================
  // Location Filters (Shared)
  // ==========================

  @ApiPropertyOptional({ example: 1, description: 'Governorate ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  governorateId?: number;

  @ApiPropertyOptional({ example: 101, description: 'District ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  districtId?: number;

  @ApiPropertyOptional({ example: 10101, description: 'Village ID' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  villageId?: number;

  // ==========================
  // Cars Filters
  // ==========================

  @ApiPropertyOptional({ description: 'Car brand UUID' })
  @IsOptional()
  @IsUUID()
  brandId?: string;

  @ApiPropertyOptional({ description: 'Car model UUID' })
  @IsOptional()
  @IsUUID()
  modelId?: string;

  @ApiPropertyOptional({ enum: CarClass, description: 'Car body type' })
  @IsOptional()
  @IsEnum(CarClass)
  bodyType?: CarClass;

  @ApiPropertyOptional({ enum: FuelType, description: 'Car fuel type' })
  @IsOptional()
  @IsEnum(FuelType)
  fuelType?: FuelType;

  @ApiPropertyOptional({
    example: 'Toyota',
    description: 'Car company',
  })
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional({
    example: 'Corolla',
    description: 'Car model',
  })
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional({
    example: 2015,
    description: 'Minimum manufacturing year',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  minYear?: number;

  @ApiPropertyOptional({
    example: 2025,
    description: 'Maximum manufacturing year',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  maxYear?: number;

  @ApiPropertyOptional({
    enum: Transmission,
    example: Transmission.automatic,
  })
  @IsOptional()
  @IsEnum(Transmission)
  transmission?: Transmission;

  @ApiPropertyOptional({
    example: 'SUV',
    description: 'Car class',
  })
  @IsOptional()
  @IsString()
  carClass?: string;

  @ApiPropertyOptional({
    enum: MechanicalCondition,
    example: MechanicalCondition.clean,
  })
  @IsOptional()
  @IsEnum(MechanicalCondition)
  mechanicalCondition?: MechanicalCondition;

  @ApiPropertyOptional({
    enum: RegistrationType,
    example: RegistrationType.new,
  })
  @IsOptional()
  @IsEnum(RegistrationType)
  registrationType?: RegistrationType;

  @ApiPropertyOptional({ enum: CategoryType })
  @IsOptional()
  @IsEnum(CategoryType)
  categoryType?: CategoryType;
}
