// generate-fuel-qr.dto.ts  (بلاغ العامل)
import { IsString, MaxLength } from 'class-validator';

export class ReportFuelQrDto {
  @IsString() @MaxLength(300) qrCodeData: string;
}
