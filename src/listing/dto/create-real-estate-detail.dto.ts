import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsInt,
  IsLatitude,
  IsLongitude,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
} from 'class-validator';

export class CreateRealEstateDetailDto {
  @ApiProperty({
    example: 'bf2d63dd-4a34-4cb4-a70d-8bbcd1c1c550',
    description: 'Real estate sub category id',
  })
  @IsNotEmpty()
  @IsUUID()
  subCategoryId: string;

  @ApiPropertyOptional({
    example: 'a8f9d4b2-5e7c-4b9a-8d12-9f1234567890',
    description: 'Ownership status id',
  })
  @IsOptional()
  @IsUUID()
  ownershipId?: string;

  @ApiPropertyOptional({
    example: 500,
    description: 'Land area in square meters',
  })
  @IsNumber()
  @Min(0)
  @Max(100_000_000)
  @IsOptional()
  areaLand?: number;

  @ApiPropertyOptional({
    example: 150,
    description: 'Residential area in square meters',
  })
  @IsNumber()
  @Min(0)
  @Max(100_000_000)
  @IsOptional()
  areaResidential?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'رقم الطابق (يُستخدم للشقق، المكاتب، والمحلات)',
  })
  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(1000)
  floorNumber?: number;

  @ApiPropertyOptional({
    example: 2,
    description: 'إجمالي عدد طوابق المبنى (يُستخدم للبيوت، الفلل، والمستودعات)',
  })
  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(1000)
  totalFloors?: number;

  @ApiPropertyOptional({
    example: 5,
  })
  @IsInt()
  @IsOptional()
  @Min(1)
  @Max(1000)
  rooms?: number;

  @ApiPropertyOptional({ example: 1, description: 'معرّف المحافظة' })
  @IsInt()
  @IsOptional()
  governorateId?: number;

  @ApiPropertyOptional({ example: 101, description: 'معرّف المنطقة/القضاء' })
  @IsInt()
  @IsOptional()
  districtId?: number;

  @ApiPropertyOptional({ example: 10101, description: 'معرّف القرية/الحي' })
  @IsInt()
  @IsOptional()
  villageId?: number;

  @ApiPropertyOptional({
    example: 'Main Street',
  })
  @IsOptional()
  @IsString()
  street?: string;

  @ApiPropertyOptional({
    description: 'نقطة دلالية أو معلم بارز قريب من العقار',
  })
  @IsOptional()
  @IsString()
  landmark?: string;

  @ApiPropertyOptional({
    example: 32.7089,
  })
  @Type(() => Number)
  @IsOptional()
  @IsLatitude()
  latitude?: number;

  @ApiPropertyOptional({
    example: 36.5668,
  })
  @Type(() => Number)
  @IsOptional()
  @IsLongitude()
  longitude?: number;
}
