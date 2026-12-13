import { ApiProperty } from '@nestjs/swagger';
import { ReviewStatus } from '@prisma/client';
import { IsIn } from 'class-validator';

export class ModerateReviewDto {
  @ApiProperty({
    enum: [ReviewStatus.approved, ReviewStatus.rejected],
    example: ReviewStatus.approved,
  })
  @IsIn([ReviewStatus.approved, ReviewStatus.rejected], {
    message: 'Invalid status. Use "approved" or "rejected"',
  })
  status: ReviewStatus;
}
