import { IsString, IsInt, IsOptional } from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class CreateGovernorateDto {
  @ApiProperty({ example: 1 })
  @IsInt()
  id: number;

  @ApiProperty({ example: 'السويداء' })
  @IsString()
  name: string;
}

export class CreateDistrictDto {
  @ApiProperty({ example: 101 })
  @IsInt()
  id: number;

  @ApiProperty({ example: 'منطقة شهبا' })
  @IsString()
  name: string;

  @ApiProperty({ example: 1 })
  @IsInt()
  governorateId: number;
}

export class CreateVillageDto {
  @ApiProperty({ example: 10101 })
  @IsInt()
  id: number;

  @ApiProperty({ example: 'عتيل' })
  @IsString()
  name: string;

  @ApiProperty({ example: 101 })
  @IsInt()
  districtId: number;
}

// DTOs للتحديث (Update) تكون كل الحقول اختيارية
export class UpdateGovernorateDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;
}

export class UpdateDistrictDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;
  
  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  governorateId?: number;
}

export class UpdateVillageDto {
  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional()
  @IsInt()
  @IsOptional()
  districtId?: number;
}