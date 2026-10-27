import {
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
  IsInt,
  Min,
  IsBooleanString,
  IsUUID,
} from 'class-validator';
import { Type, Transform } from 'class-transformer';
import {
  Currency,
  ListingType,
  Transmission,
  MechanicalCondition,
  RegistrationType,
  FuelType,
} from '@prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetPublicCarDto {
  @ApiPropertyOptional({ example: 1, default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({ example: 10, default: 10 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  limit?: number = 10;

  @ApiPropertyOptional({ enum: ListingType })
  @IsOptional()
  @IsEnum(ListingType)
  listingType?: ListingType;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  minPrice?: number;

  @ApiPropertyOptional()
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

  @ApiPropertyOptional({ example: 'true' })
  @IsOptional()
  @IsBooleanString()
  isNegotiable?: string;

  @ApiPropertyOptional({ example: 'false' })
  @IsOptional()
  @IsBooleanString()
  priceOnCall?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  company?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  model?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  minYear?: number;

  @ApiPropertyOptional()
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  maxYear?: number;

  @ApiPropertyOptional({ enum: Transmission })
  @IsOptional()
  @IsEnum(Transmission)
  transmission?: Transmission;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  carClass?: string;

  @ApiPropertyOptional({ enum: MechanicalCondition })
  @IsOptional()
  @IsEnum(MechanicalCondition)
  mechanicalCondition?: MechanicalCondition;

  @ApiPropertyOptional({ enum: RegistrationType })
  @IsOptional()
  @IsEnum(RegistrationType)
  registrationType?: RegistrationType;

  @ApiPropertyOptional({ example: 'true' })
  @IsOptional()
  @IsBooleanString()
  isFeatured?: string;

  @ApiPropertyOptional({
    enum: FuelType,
    example: FuelType.gasoline,
    description: 'نوع الوقود',
  })
  @IsEnum(FuelType)
  @IsOptional()
  fuelType?: FuelType;
}
