import { ApiProperty } from '@nestjs/swagger';


export class DeleteImageResponseDto {

    @ApiProperty({
        example: 'Image deleted successfully',
    })
    message: string;


    @ApiProperty({
        example: {},
        type: Object,
    })
    data: object;

}