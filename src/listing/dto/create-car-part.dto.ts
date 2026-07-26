import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { PartCondition } from '@prisma/client';
import {
    IsString,
    IsNotEmpty,
    IsEnum,
    IsOptional
} from 'class-validator';




    export class CreateCarPartDto {
        
        @ApiProperty({
            example:'Engine',
            description:'Car part name'
        })
        @IsString()
        @IsNotEmpty()
        partName: string;
    
        @ApiProperty({
            enum:PartCondition,
            example:PartCondition.used
        })
        @IsEnum(PartCondition)
        condition: PartCondition;

        @ApiPropertyOptional({
            example:'Changed in 2025'
        })
        @IsOptional()
        @IsString()
        notes?: string;
    }

    

