import { IsEnum } from 'class-validator';
import { UserStatus } from '@prisma/client';
import { ApiProperty } from '@nestjs/swagger';

export class UpdateUserStatusDto {
  @ApiProperty({
    example: 'suspended',
    enum: UserStatus,
  })
  @IsEnum(UserStatus)
  status: UserStatus;
}
