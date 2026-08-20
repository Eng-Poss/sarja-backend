import { IsString, MinLength } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class DeleteAccountDto {
  @ApiProperty({
    description: 'كلمة المرور الحالية للتأكيد',
    example: 'Password123',
  })
  @IsString()
  @MinLength(8)
  password: string;
}
