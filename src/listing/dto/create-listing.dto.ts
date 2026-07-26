import {
    IsString,
    IsNumber,
    IsNotEmpty,
    IsEnum,
    Min,
    ValidateNested,
    IsOptional,
    IsUUID
}from 'class-validator';
import { ListingType } from "@prisma/client";
import { CreateCarDetailDto } from './create-car-detail.dto';
import { Type } from 'class-transformer';
import { CreateRealEstateDetailDto } from './create-real-estate-detail.dto';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateListingDto {

    @ApiProperty({
        example: '2019 Toyota Corolla in excellent condition',
        description: 'Listing title',
    })
    @IsString()
    @IsNotEmpty()
    title: string;

    @ApiProperty({
        example:'Single owner, full service history, no accidents, recently serviced.',
        description: 'Listing description',
    })
    @IsString()
    @IsNotEmpty()
    description:string;

    @ApiProperty({
        example:18500.50,
        description:'Listing price'
    })
    @IsNumber()
    @IsNotEmpty()
    @Min(1)
    price: number;


    @ApiProperty({
        enum: ListingType,
        example: ListingType.buy,
        description: 'Listing type',
    })
    @IsEnum(ListingType)
    listingType:ListingType;

    @ApiProperty({
        example:'bf2d63dd-4a34-4cb4-a70d-8bbcd1c1c550',
        description:'Category ID'
    })
    @IsUUID()
    categoryId: string; 

    @ApiPropertyOptional({
        type: CreateCarDetailDto,
        description: 'Car details (required for car listings)',
    })
    @Type(()=> CreateCarDetailDto)
    @ValidateNested()
    @IsOptional()
    carDetail?: CreateCarDetailDto;

    @ApiPropertyOptional({
        type: CreateRealEstateDetailDto,
        description: 'Real estate details (required for property listings)',
    })
    @Type(()=> CreateRealEstateDetailDto)
    @ValidateNested()
    @IsOptional()
    realEstateDetail?:CreateRealEstateDetailDto;


}