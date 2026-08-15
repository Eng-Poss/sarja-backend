import { IsString, IsInt, IsUUID, IsOptional, Min, Max } from 'class-validator';

export class AdminCreateReviewDto {
  @IsUUID()
  listingId: string;

  @IsUUID()
  userId: string;

  @IsInt()
  @Min(1)
  @Max(5)
  rating: number;

  @IsOptional()
  @IsString()
  comment?: string;
}
