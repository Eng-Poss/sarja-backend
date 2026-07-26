import { IsString,MinLength } from "class-validator";
import { ApiProperty } from '@nestjs/swagger';

export class LoginDto {
    @ApiProperty({
        example:'0998123456',
    })
    @IsString()
    phone: string;

    @ApiProperty({
        example:'Saed@2026',
        minLength:8
    })
    @IsString()
    @MinLength(8)
    password: string;

}