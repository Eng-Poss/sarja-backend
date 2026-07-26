import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsInt,
    IsOptional,
    IsString,
    Max,
    Min,
} from 'class-validator';


export class CreateReviewDto {


    @ApiProperty({
        example: 5,
        minimum: 1,
        maximum: 5,
        description: 'Rating from 1 to 5'
    })
    @IsInt()
    @Min(1)
    @Max(5)
    rating: number;


    @ApiPropertyOptional({
        example: 'Very professional seller and everything matched the description.',
        description: 'Optional review comment'
    })
    @IsOptional()
    @IsString()
    comment?: string;

}