import { ApiProperty } from '@nestjs/swagger';

export class ErrorResponseDto {

    @ApiProperty({
        example: 'LISTING_NOT_FOUND',
        description: 'Application error code',
    })
    code: string;


    @ApiProperty({
        example: 'Listing not found',
        description: 'Error message',
    })
    message: string;


    @ApiProperty({
        example: 404,
        description: 'HTTP status code',
    })
    statusCode: number;

}