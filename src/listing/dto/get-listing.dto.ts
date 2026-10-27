import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  Currency,
  ListingType,
  RegistrationType,
  Transmission,
  MechanicalCondition,
} from '@prisma/client';
import { Type, Transform } from 'class-transformer';
import {
  IsOptional,
  IsInt,
  Min,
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
  @Transform(({ value, obj }) => {
    const val = value ?? obj?.Currency;
    if (typeof val === 'string') {
      const lower = val.trim().toLowerCase();
      if (lower === 'dollar' || lower === 'usd') return Currency.Dollar;
      if (lower === 'lira' || lower === 'syp') return Currency.lira;
    }
    return val;
  })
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

  @ApiPropertyOptional({
    example: 'Swaida',
    description: 'Region filter',
  })
  @IsOptional()
  @IsString()
  region?: string;

  @ApiPropertyOptional({
    example: 'Shahba',
    description: 'Village or neighborhood filter',
  })
  @IsOptional()
  @IsString()
  village?: string;

  // ==========================
  // Cars Filters
  // ==========================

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

  @IsOptional()
  @IsString()
  categoryType?: string;
}
