import { ApiProperty } from '@nestjs/swagger';
import { IsNotEmpty, IsString } from 'class-validator';

export class SendOtpDto {
  @ApiProperty({ example: '0999123456' })
  @IsString()
  @IsNotEmpty()
  phone: string;
}
