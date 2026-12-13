// verify-redemption.dto.ts
import { IsString, MaxLength } from 'class-validator';

export class VerifyRedemptionDto {
  @IsString() @MaxLength(300) qrCodeData: string;
}
