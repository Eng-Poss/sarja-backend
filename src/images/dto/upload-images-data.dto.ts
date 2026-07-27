import { ApiProperty } from '@nestjs/swagger';
import { ImageResponseDto } from './image-response.dto';

export class UploadImagesDataDto {

    @ApiProperty({
        type: [ImageResponseDto],
        description: 'Uploaded listing images',
    })
    images: ImageResponseDto[];
}