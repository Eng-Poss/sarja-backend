import { ApiProperty } from '@nestjs/swagger';
import { ImageResponseDto } from './image-response.dto';
import { UploadImagesDataDto } from './upload-images-data.dto';


export class UploadImagesResponseDto {

    @ApiProperty({
        example: 'Images uploaded successfully',
    })
    message: string;


    @ApiProperty({
        type: UploadImagesDataDto,
    })
    data: UploadImagesDataDto;

}