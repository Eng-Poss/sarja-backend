import { RegistrationType, Transmission, MechanicalCondition } from '@prisma/client';
import {
    IsString,
    IsNotEmpty,
    IsInt,Min,IsEnum,
    Max,IsOptional,
    ValidateNested
} from 'class-validator';
import { CreateCarPartDto } from './create-car-part.dto';
import { Type } from 'class-transformer';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateCarDetailDto {
    @ApiProperty({
        example: 'Toyota',
        description: 'Car manufacturer company'
    })
    @IsString()
    @IsNotEmpty()
    company: string;

    @ApiProperty({
        example: 'Corolla',
        description: 'Car model'
    })
    @IsString()
    @IsNotEmpty()
    model: string;

        
    @ApiProperty({
        example: 2019,
        description: 'Manufacturing year'
    })
    @IsInt()
    @IsNotEmpty()
    @Min(1950) 
    @Max(new Date().getFullYear() + 1)
    year: number;

    @ApiProperty({
        example: 85000,
        description: 'Car mileage'
        })
    @IsInt()
    @IsNotEmpty()
    @Min(0)
    odometer: number;

    @ApiProperty({
        enum: RegistrationType,
        example: RegistrationType.old,
        description: 'Registration status'
    })
    @IsEnum(RegistrationType)
    registrationType: RegistrationType;

    @ApiProperty({
        enum: Transmission,
        example: Transmission.automatic,
        description: 'Transmission type'
    })
    @IsEnum(Transmission)
    transmission: Transmission;

    @ApiProperty({
        enum: MechanicalCondition,
        example: MechanicalCondition.clean,
        description: 'Mechanical condition'
    })
    @IsEnum(MechanicalCondition)
    mechanicalCondition: MechanicalCondition;

    @ApiPropertyOptional({
        example:'Engine replaced',
        description:'Details about replaced or used parts'
    })
    @IsOptional()
    @IsString()
    usedPartsDetails?:string;

    @ApiPropertyOptional({
        example:'SUV',
        description:'Car category/class'
    })
    @IsString()
    @IsOptional()
    carClass?:string;

    @ApiPropertyOptional({
        type:[CreateCarPartDto],
        description:'List of replaced or modified parts'
    })
    @IsOptional()
    @Type(()=> CreateCarPartDto)
    @ValidateNested({each:true})
    parts?:CreateCarPartDto[]
}
