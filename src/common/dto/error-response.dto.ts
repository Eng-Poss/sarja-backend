import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {

    @ApiProperty({
        example:{
            code:"VALIDATION_ERROR",
            message:"Invalid request data",
            statusCode:400
        }
    })
    error:{
        code:string;
        message:string;
        statusCode:number;
    };

}