    import {Controller,Delete,Param,ParseUUIDPipe,Post,UploadedFiles,UseGuards,UseInterceptors,} from '@nestjs/common';
    import { FilesInterceptor } from '@nestjs/platform-express';
    import { AuthGuard } from '@nestjs/passport';
    import {ApiBearerAuth,ApiBody,ApiConsumes,ApiOperation,ApiParam,ApiResponse,ApiTags,} from '@nestjs/swagger';
    import { ImagesService } from './images.service';
    import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
    import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
    import { multerConfig } from './config/multer.config';
    import { UploadImagesResponseDto } from './dto/upload-images-response.dto';
    import { DeleteImageResponseDto } from './dto/delete-image-response.dto';
import { ErrorResponseDto } from 'src/common/dto/error-response.dto';
    
    
    @ApiTags('Images')
    @ApiBearerAuth('access-token')
    @Controller('listings/:listingId/images')
    @UseGuards(AuthGuard('jwt'))
    export class ImagesController {
    
        constructor(
        private readonly imagesService: ImagesService,
        ) {}
    
    
        @Post()
        @ApiOperation({
        summary: 'Upload listing images',
        description:
            'Upload up to 20 images for a listing',
        })
        @ApiParam({
        name: 'listingId',
        description: 'Listing UUID',
        example:
            '6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab',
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
        type: UploadImagesResponseDto,
        })
        @ApiResponse({
            status:400,
            description:'Invalid upload request',
            type: ErrorResponseDto,
        })
        @ApiResponse({
            status:403,
            description:'Forbidden',
            type: ErrorResponseDto,
        })
        @ApiResponse({
            status:404,
            description:'Listing not found',
            type: ErrorResponseDto,
        })
        @UseInterceptors(
        FilesInterceptor(
            'images',
            20,
            multerConfig,
        ),
        )
        uploadImages(
    
        @Param(
            'listingId',
            ParseUUIDPipe,
        )
        listingId:string,
    
    
        @CurrentUser()
        user:JwtPayload,
    
    
        @UploadedFiles()
        files:Express.Multer.File[],
    
        ){
    
        return this.imagesService.uploadImages(
            listingId,
            user.sub,
            files,
        );
    
        }
    
    
    
    
        @Delete(':imageId')
        @ApiOperation({
            summary:'Delete listing image',
            description:'Delete one image from listing',
        })
        @ApiParam({
            name:'imageId',
            description:'Image UUID',
            example:
            '51b3c9f2-8456-4d2b-aeb9-7cb2d6a0ef42',
        })
        @ApiResponse({
            status:200,
            description:'Image deleted successfully',
            type:DeleteImageResponseDto,
        })
        @ApiResponse({
            status:403,
            description:'Forbidden',
            type: ErrorResponseDto,
        })
        @ApiResponse({
            status:404,
            description:'Image not found',
            type: ErrorResponseDto,
        })
        deleteImage(
    
        @Param(
            'imageId',
            ParseUUIDPipe,
        )
        imageId:string,
    
    
        @CurrentUser()
        user:JwtPayload,
    
        ){
    
        return this.imagesService.deleteImage(
            imageId,
            user.sub,
        );
    
        }
    
    }