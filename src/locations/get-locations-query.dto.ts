import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBooleanString,
  IsInt,
  IsOptional,
  IsString,
  Max,
  Min,
} from 'class-validator';

export class GetLocationsQueryDto {
  @ApiPropertyOptional({ example: 1, default: 1, description: 'Page number' })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = 1;

  @ApiPropertyOptional({
    example: 20,
    default: 20,
    description: 'Items per page (max 100)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit?: number = 20;

  @ApiPropertyOptional({
    example: 'false',
    description: 'Set to "true" to return all items without pagination',
  })
  @IsOptional()
  @IsBooleanString()
  all?: string;

  @ApiPropertyOptional({ description: 'Search by location name' })
  @IsOptional()
  @IsString()
  search?: string;
}

export class GetGovernoratesQueryDto {
  @ApiPropertyOptional({
    example: 'false',
    description: 'Set to "true" to include districts inside each governorate',
  })
  @IsOptional()
  @IsBooleanString()
  includeDistricts?: string;

  @ApiPropertyOptional({ description: 'Search by governorate name' })
  @IsOptional()
  @IsString()
  search?: string;
}
