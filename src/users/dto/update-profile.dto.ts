import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString } from 'class-validator';

export class UpdateProfileDto {

    @ApiPropertyOptional({
        example:'Saed'
    })
    @IsOptional()
    @IsString()
    firstName?: string;

    @ApiPropertyOptional({
        example:'Kayan'
    })
    @IsOptional()
    @IsString()
    middleName?: string;

    @ApiPropertyOptional({
        example:'Alhassan'
    })
    @IsOptional()
    @IsString()
    lastName?: string;

    @ApiPropertyOptional({
        example:'0998123456'
    })
    @IsOptional()
    @IsString()
    phone?: string;

    @ApiPropertyOptional({
        example:'Shahba'
    })    
    @IsOptional()
    @IsString()
    location?: string;
}