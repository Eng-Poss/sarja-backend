// claim-fuel-qr.dto.ts
import { IsInt, IsOptional, IsString, MaxLength, Min } from 'class-validator';

export class ClaimFuelQrDto {
  @IsString() @MaxLength(300) qrCodeData: string;
  @IsOptional() @IsInt() @Min(1) scannedAt?: number; // ثوانٍ، للعرض فقط
}
