    import {Controller,Delete,Body,Patch,Param,ParseUUIDPipe,Post,UploadedFiles,UseGuards,UseInterceptors,} from '@nestjs/common';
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
import { UpdateImageOrderDto } from './dto/update-image-order.dto';
    
    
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
            schema:{
                example:{
                    code:'INVALID_IMAGE_UPLOAD',
                    message:'No images uploaded',
                    statusCode:400,
                }
            }
        })@ApiResponse({
            status:403,
            description:'Forbidden',
            schema:{
                example:{
                    code:'FORBIDDEN',
                    message:'You are not allowed to upload images for this listing',
                    statusCode:403,
                }
            }
        })@ApiResponse({
            status:404,
            description:'Listing not found',
            schema:{
                example:{
                    code:'LISTING_NOT_FOUND',
                    message:'Listing not found',
                    statusCode:404,
                }
            }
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
        @Patch('update-all')
        @UseInterceptors(FilesInterceptor('images', 20)) // يقبل حتى 20 ملفاً تحت اسم الحقل 'images'
        @ApiOperation({
            summary: 'Replace all listing images',
            description: 'Deletes all existing images and uploads new ones. Max 20 images.',
        })
        @ApiParam({ name: 'listingId', format: 'uuid', description: 'Listing UUID' })
        @ApiConsumes('multipart/form-data')
        @ApiBody({
            schema: {
                type: 'object',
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
            status: 200,
            description: 'Images replaced successfully',
            schema: {
                example: {
                    message: 'Images updated successfully',
                    data: {
                        images: [
                            { id: 'new-img-uuid-1', imageUrl: 'https://...', orderIndex: 0 },
                            { id: 'new-img-uuid-2', imageUrl: 'https://...', orderIndex: 1 },
                        ],
                    },
                },
            },
        })
        async updateImages(
            @Param('listingId') listingId: string,
            @CurrentUser() user: JwtPayload,
            @UploadedFiles() files: Express.Multer.File[],
        ) {
            return this.imagesService.updateImages(listingId, user.sub, files);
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
        })@ApiResponse({
            status:403,
            description:'Forbidden',
            schema:{
                example:{
                    code:'FORBIDDEN',
                    message:'You are not allowed to delete this image',
                    statusCode:403,
                }
            }
        })
        @ApiResponse({
            status:404,
            description:'Image not found',
            schema:{
                example:{
                    code:'IMAGE_NOT_FOUND',
                    message:'Image not found',
                    statusCode:404,
                }
            }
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