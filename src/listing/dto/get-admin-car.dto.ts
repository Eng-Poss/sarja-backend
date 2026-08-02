    import { IsOptional, IsString, IsNumber, IsEnum, IsInt, IsBooleanString } from 'class-validator';
    import { Type } from 'class-transformer';
    import { ListingStatus, Transmission, MechanicalCondition, RegistrationType, FuelType } from '@prisma/client';
    import { ApiPropertyOptional } from '@nestjs/swagger';

    export class GetAdminCarListingsDto {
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

    // فلاتر السيارات
    @ApiPropertyOptional()
    @IsOptional() @IsString()
    company?: string;

    @ApiPropertyOptional()
    @IsOptional() @IsString()
    model?: string;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsInt()
    minYear?: number;

    @ApiPropertyOptional()
    @IsOptional() @Type(() => Number) @IsInt()
    maxYear?: number;

    @ApiPropertyOptional({ enum: Transmission })
    @IsOptional() @IsEnum(Transmission)
    transmission?: Transmission;

    @ApiPropertyOptional({ enum: MechanicalCondition })
    @IsOptional() @IsEnum(MechanicalCondition)
    mechanicalCondition?: MechanicalCondition;

    @ApiPropertyOptional({ enum: RegistrationType })
    @IsOptional() @IsEnum(RegistrationType)
    registrationType?: RegistrationType;

    @ApiPropertyOptional({
        enum: FuelType,
        example: FuelType.gasoline,
        description: 'نوع الوقود',
      })
      @IsEnum(FuelType)
      @IsOptional()
      fuelType?: FuelType;
    }
    