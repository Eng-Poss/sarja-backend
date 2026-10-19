// src/modules/loyalty/dto/redeem-reward.dto.ts
import { IsUUID } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

export class RedeemRewardDto {
  @ApiProperty({ example: 'uuid-reward-id' })
  @IsUUID()
  rewardId: string;
}