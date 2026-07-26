import {Controller,Post,Param,ParseUUIDPipe,UploadedFiles,UseGuards,UseInterceptors, Delete,} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { AuthGuard } from '@nestjs/passport';
import { ImagesService } from './images.service';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
import { multerConfig } from './config/multer.config';
import {
    ApiBearerAuth,
    ApiBody,
    ApiConsumes,
    ApiOperation,
    ApiParam,
    ApiResponse,
    ApiTags,
} from '@nestjs/swagger';

@ApiTags('Images')
@ApiBearerAuth('access-token')
@Controller('listings/:listingId/images')
@UseGuards(AuthGuard('jwt'))
export class ImagesController {
    constructor(
    private readonly imagesService: ImagesService,
    ) {}
    @ApiOperation({
        summary: 'Upload listing images',
    })
    @ApiParam({
        name: 'listingId',
        example: '6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab',
        description: 'Listing ID',
    })
    @ApiConsumes('multipart/form-data')
    @ApiBody({
        schema: {
        type: 'object',
        required: ['images'],
        properties: {
            images: {
            type: 'array',
            items: {
                type: 'string',
                format: 'binary',
            },
            },
        },
        },
    })
    @ApiResponse({
        status: 201,
        description: 'Images uploaded successfully',
    })
    @ApiResponse({
        status: 400,
        description: 'No images uploaded or maximum images exceeded',
    })
    @ApiResponse({
        status: 403,
        description: 'You are not allowed to upload images to this listing',
    })
    @ApiResponse({
        status: 404,
        description: 'Listing not found',
    })
    @Post()
    @UseInterceptors(
    FilesInterceptor('images', 20, multerConfig),
    )
    uploadImages(
    @Param('listingId', ParseUUIDPipe)
    listingId: string,

    @CurrentUser()
    user: JwtPayload,

    @UploadedFiles()
    files: Express.Multer.File[],
    ) {
    return this.imagesService.uploadImages(
        listingId,
        user.sub,
        files,
    );
    }

    @ApiOperation({
        summary: 'Delete listing image',
    })
    @ApiParam({
        name: 'imageId',
        example: '51b3c9f2-8456-4d2b-aeb9-7cb2d6a0ef42',
        description: 'Image ID',
    })
    @ApiResponse({
        status: 200,
        description: 'Image deleted successfully',
    })
    @ApiResponse({
        status: 403,
        description: 'You are not allowed to delete this image',
    })
    @ApiResponse({
        status: 404,
        description: 'Image not found',
    })
    @Delete(':imageId')
    deleteImage(
    @Param('imageId', ParseUUIDPipe)
    imageId: string,

    @CurrentUser()
    user: JwtPayload,
) {
    return this.imagesService.deleteImage(
        imageId,
        user.sub,
    );
}
}