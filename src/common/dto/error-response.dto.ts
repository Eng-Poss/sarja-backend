import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {

    @ApiProperty({
        example: 'ERROR_CODE',
    })
    code: string;


    @ApiProperty({
        example: 'Error message',
    })
    message: string;


    @ApiProperty({
        example: 400,
    })
    statusCode: number;

}