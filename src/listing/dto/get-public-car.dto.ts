import {
  IsOptional,
  IsString,
  IsNumber,
  IsEnum,
  IsInt,
  Min,
  Max,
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
  CarClass,
} from '@prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';
import { normalizeCurrencyInput } from './currency.transform';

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
  @Max(100)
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
  @Transform(
    ({ value, obj }: { value: unknown; obj: Record<string, unknown> }) =>
      normalizeCurrencyInput(value, obj?.Currency),
  )
  @IsEnum(Currency, { message: 'Currency must be either Dollar or lira' })
  currency?: Currency;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  search?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsUUID()
  categoryId?: string;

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
}
