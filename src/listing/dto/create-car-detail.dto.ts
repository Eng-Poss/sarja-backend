import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  CarClass,
  FuelType,
  MechanicalCondition,
  RegistrationType,
  Transmission,
} from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  Min,
  ValidateNested,
} from 'class-validator';
import { CreateCarPartDto } from './create-car-part.dto';

export class CreateCarDetailDto {
  @ApiProperty({
    example: 'Toyota',
    description: 'Car manufacturer company',
  })
  @IsString()
  @IsNotEmpty()
  company: string;

  @ApiProperty({
    example: 'Corolla',
    description: 'Car model',
  })
  @IsString()
  @IsNotEmpty()
  model: string;

  @IsOptional()
  @IsUUID()
  brandId?: string;

  @IsOptional()
  @IsUUID()
  modelId?: string;

  @IsOptional()
  @IsEnum(CarClass)
  bodyType?: CarClass;

  @ApiProperty({
    example: 2019,
    description: 'Manufacturing year',
  })
  @IsInt()
  @IsNotEmpty()
  @Min(1950)
  @Max(new Date().getFullYear() + 1)
  year: number;

  @ApiProperty({
    example: 85000,
    description: 'Car mileage',
  })
  @IsInt()
  @IsNotEmpty()
  @Min(0)
  @Max(10_000_000)
  odometer: number;

  @ApiProperty({
    enum: RegistrationType,
    example: RegistrationType.old,
    description: 'Registration status',
  })
  @IsEnum(RegistrationType)
  registrationType: RegistrationType;

  @ApiProperty({
    enum: Transmission,
    example: Transmission.automatic,
    description: 'Transmission type',
  })
  @IsEnum(Transmission)
  transmission: Transmission;

  @ApiProperty({
    enum: MechanicalCondition,
    example: MechanicalCondition.clean,
    description: 'Mechanical condition',
  })
  @IsEnum(MechanicalCondition)
  mechanicalCondition: MechanicalCondition;

  @ApiPropertyOptional({
    description: 'تفاصيل القطع المستعملة أو المستبدلة',
    example: 'تم تغيير المحرك والجير في 2023، الإطارات جديدة',
  })
  @IsOptional()
  @IsString()
  usedPartsDetails?: string;

  @ApiPropertyOptional({
    example: 'SUV',
    description: 'Car category/class',
  })
  @IsString()
  @IsOptional()
  carClass?: string;

  @IsEnum(FuelType)
  @IsOptional()
  fuelType?: FuelType;

  @IsOptional()
  @Type(() => CreateCarPartDto)
  @ValidateNested({ each: true })
  parts?: CreateCarPartDto[];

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

  @ApiPropertyOptional({ example: 'شارع المطار', description: 'اسم الشارع' })
  @IsString()
  @IsOptional()
  street?: string;

  @ApiPropertyOptional({
    example: 'بجانب جامع النور',
    description: 'نقطة دلالية',
  })
  @IsString()
  @IsOptional()
  landmark?: string;
}
