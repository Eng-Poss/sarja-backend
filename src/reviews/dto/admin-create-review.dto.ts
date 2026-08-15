import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsInt, IsOptional, IsString, Max, Min, IsUUID } from 'class-validator';

export class AdminCreateReviewDto {
  @ApiProperty({
    example: '1941c06f-1362-4f8d-95ba-f44869155f53',
  })
  @IsUUID()
  listingId: string;

  @ApiProperty({
    example: '7d277e8a-7175-44c4-9fb9-e57ceaafc12a',
  })
  @IsUUID()
  userId: string;

  @ApiProperty({
    description: 'التقييم من 1 إلى 5',
    example: 5,
    minimum: 1,
    maximum: 5,
  })
  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @ApiPropertyOptional({
    description: ' اختياري',
  })
  @IsOptional()
  @IsString()
  comment?: string;
}
