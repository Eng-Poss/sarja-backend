import { IsEnum, IsOptional, IsBooleanString, IsString } from 'class-validator';
import { ListingStatus } from '@prisma/client';
import { ApiPropertyOptional } from '@nestjs/swagger';

export class GetAdminListingsDto {

    @ApiPropertyOptional({
        enum: ListingStatus,
        example: ListingStatus.pending,
        description: 'Filter listings by status',
    })
    @IsOptional()
    @IsEnum(ListingStatus)
    status?: ListingStatus;


    @ApiPropertyOptional({
        example: 'true',
        description: 'Filter featured listings',
    })
    @IsOptional()
    @IsBooleanString()
    isFeatured?: string;


    @ApiPropertyOptional({
        example: 'false',
        description: 'Filter reserved listings',
    })
    @IsOptional()
    @IsBooleanString()
    isReserved?: string;


    @ApiPropertyOptional({
        example: 'Toyota',
        description: 'Search by listing title or description',
    })
    @IsOptional()
    @IsString()
    search?: string;

}