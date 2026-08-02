    import { IsOptional, IsString, IsNumber, IsEnum, IsBooleanString, IsInt, Min } from 'class-validator';
    import { Type } from 'class-transformer';
    import { ListingStatus } from '@prisma/client';
    import { ApiPropertyOptional } from '@nestjs/swagger';

    export class GetAdminRealEstateListingsDto {
    @ApiPropertyOptional({ enum: ListingStatus })
    @IsOptional() @IsEnum(ListingStatus)
    status?: ListingStatus;

    @ApiPropertyOptional({ example: 'true' })
    @IsOptional() @IsBooleanString()
    isFeatured?: string;

    @ApiPropertyOptional({ example: 'false' })
    @IsOptional() @IsBooleanString()
    isReserved?: string;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    search?: string;

    // فلاتر العقارات
    @ApiPropertyOptional()
    @IsOptional() @IsString()
    region?: string;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    village?: string;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsNumber()
    minArea?: number;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsNumber()
    maxArea?: number;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    ownershipId?: string;


      // ... باقي الحقول ...

  @ApiPropertyOptional({
    example: 3,
    description: 'Number of rooms (فرغلا ددع)',
  })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  rooms?: number;
    }
    


    