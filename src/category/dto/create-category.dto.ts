import { ApiProperty, ApiPropertyOptional } from "@nestjs/swagger";
import { CategoryLevel, CategoryType } from "@prisma/client";
import { IsEnum, IsNotEmpty, IsOptional, IsString, IsUUID,   } from "class-validator";

export class CreateCategoryDto{

    @ApiPropertyOptional({
        example:'7d2e7c10-2f1d-4f4a-8c91-1f6b2f2e8c21',
        description:'Parent category id for sub categories'
    })
    @IsUUID()
    @IsOptional()
    parentId? : string;

    @ApiProperty({
        example:'Apartments',
        description:'Category name'
    })
    @IsString()
    @IsNotEmpty()
    name: string;

    @ApiProperty({
        enum: CategoryType,
        enumName: 'CategoryType',
        example: CategoryType.real_estate,
    })
    @IsEnum(CategoryType)
    @IsNotEmpty()
    type : CategoryType;


}