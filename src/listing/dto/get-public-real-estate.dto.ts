    import { IsOptional, IsString, IsNumber, IsEnum, IsInt, Min, IsBooleanString, IsUUID } from 'class-validator';
    import { Type } from 'class-transformer';
    import { ListingType } from '@prisma/client';
    import { ApiPropertyOptional } from '@nestjs/swagger';

    export class GetPublicRealEstateDto {
    @ApiPropertyOptional({ example: 1, default: 1 })
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    page?: number = 1;

    @ApiPropertyOptional({ example: 10, default: 10 })
    @IsOptional() @Type(() => Number) @IsInt() @Min(1)
    limit?: number = 10;

    @ApiPropertyOptional({ enum: ListingType })
    @IsOptional() @IsEnum(ListingType)
    listingType?: ListingType;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsNumber()
    minPrice?: number;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsNumber()
    maxPrice?: number;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    search?: string;

    @ApiPropertyOptional()
    @IsOptional() @IsUUID()
    categoryId?: string;

    // 🔥 فلاتر العقارات الخاصة
    @ApiPropertyOptional()
    @IsOptional() @IsUUID()
    ownershipId?: string;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsNumber()
    minArea?: number;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsNumber()
    maxArea?: number;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    region?: string;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    village?: string;

    @ApiPropertyOptional({ example: 'true' })
    @IsOptional() @IsBooleanString()
    isFeatured?: string;
    @ApiPropertyOptional({
    example: 3,
  })
    @IsOptional()
    @Type(() => Number)
    @IsInt()
    @Min(1)
    rooms?: number;
    }