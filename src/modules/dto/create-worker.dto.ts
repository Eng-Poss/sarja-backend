import {
  IsEnum,
  IsOptional,
  IsString,
  Matches,
  MinLength,
} from 'class-validator';
import { OutletType } from '@prisma/client';

export class CreateWorkerDto {
  @Matches(/^\+?[0-9]{8,15}$/) phone: string;
  @IsString() @MinLength(8) password: string;
  @IsOptional() @IsString() firstName?: string;
  @IsOptional() @IsString() lastName?: string;
  @IsOptional() @IsEnum(OutletType) outletType?: OutletType; // الافتراضي gas_station
}
