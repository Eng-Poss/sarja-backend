import { ApiPropertyOptional } from '@nestjs/swagger';
import {
    IsInt,
    IsOptional,
    IsString,
    Max,
    Min,
} from 'class-validator';


export class UpdateReviewDto {

    @ApiPropertyOptional({
        example: 4,
        minimum: 1,
        maximum: 5,
        description: 'Updated rating'
    })
    @IsOptional()
    @IsInt()
    @Min(1)
    @Max(5)
    rating?: number;


    @ApiPropertyOptional({
        example: 'After using it for a week, everything is still great.',
        description: 'Updated review comment'
    })
    @IsOptional()
    @IsString()
    comment?: string;

}