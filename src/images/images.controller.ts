import {
  Body,
  Controller,
  Delete,
  Logger,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Req,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import {
  ApiBearerAuth,
  ApiBody,
  ApiConsumes,
  ApiOperation,
  ApiParam,
  ApiResponse,
  ApiTags,
} from '@nestjs/swagger';
import type { Request } from 'express';
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import { JwtAuthGuard } from 'src/auth/guards/jwt-auth.guard';
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
import { RateLimit } from 'src/common/guards/rate-limit.guard';
import { getClientIp } from 'src/common/utils/request.util';
import { multerConfig } from './config/multer.config';
import { DeleteImageResponseDto } from './dto/delete-image-response.dto';
import { ReplaceImagesDto } from './dto/update-image-order.dto';
import { UploadImagesResponseDto } from './dto/upload-images-response.dto';
import { ImagesService } from './images.service';

@ApiTags('Images')
@ApiBearerAuth('access-token')
@Controller('listings/:listingId/images')
@UseGuards(JwtAuthGuard)
export class ImagesController {
  private readonly logger = new Logger(ImagesController.name);
  constructor(private readonly imagesService: ImagesService) {}

  @Post()
  @RateLimit({ limit: 20, windowSeconds: 60 })
  @ApiOperation({
    summary: 'Upload listing images',
    description: 'Upload up to 20 images for a listing',
  })
  @ApiParam({
    name: 'listingId',
    description: 'Listing UUID',
    example: '6f4bb9c3-69b8-4d0c-a3fc-cb5f63e4f9ab',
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
    status: 400,
    description: 'Invalid upload request',
    schema: {
      example: {
        code: 'INVALID_IMAGE_UPLOAD',
        message: 'No images uploaded',
        statusCode: 400,
      },
    },
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden',
    schema: {
      example: {
        code: 'FORBIDDEN',
        message: 'You are not allowed to upload images for this listing',
        statusCode: 403,
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Listing not found',
    schema: {
      example: {
        code: 'LISTING_NOT_FOUND',
        message: 'Listing not found',
        statusCode: 404,
      },
    },
  })
  @UseInterceptors(FilesInterceptor('images', 20, multerConfig))
  uploadImages(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @CurrentUser() user: JwtPayload,
    @UploadedFiles() uploadedFiles: Express.Multer.File[] | undefined,
    @Req() req: Request,
  ) {
    const files = uploadedFiles ?? [];
    const ip = getClientIp(req);
    this.logger.log(
      `UPLOAD_IMAGES | User: ${user.sub} | Listing: ${listingId} | Count: ${files.length} | IP: ${ip}`,
    );

    return this.imagesService.uploadImages(listingId, user.sub, files);
  }

  @Patch()
  @RateLimit({ limit: 20, windowSeconds: 60 })
  @UseInterceptors(FilesInterceptor('images', 20, multerConfig))
  @ApiOperation({
    summary: 'Replace selected listing images',
    description:
      'Replace one or more existing images while keeping the other images unchanged.',
  })
  @ApiParam({
    name: 'listingId',
    format: 'uuid',
    description: 'Listing UUID',
  })
  @ApiConsumes('multipart/form-data')
  @ApiBody({
    schema: {
      type: 'object',
      required: ['imageIds', 'images'],
      properties: {
        imageIds: {
          type: 'array',
          items: {
            type: 'string',
            format: 'uuid',
          },
        },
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
        message: 'Images replaced successfully',
        data: {
          images: [
            {
              id: 'image-uuid-1',
              imageUrl: 'https://example.com/new-image.jpg',
              orderIndex: 0,
            },
          ],
        },
      },
    },
  })
  replaceImages(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @CurrentUser() user: JwtPayload,
    @Body() dto: ReplaceImagesDto,
    @UploadedFiles() uploadedFiles: Express.Multer.File[] | undefined,
    @Req() req: Request,
  ) {
    const files = uploadedFiles ?? [];
    const ip = getClientIp(req);
    this.logger.log(
      `REPLACE_IMAGES | User: ${user.sub} | Listing: ${listingId} | Count: ${files.length} | IP: ${ip}`,
    );

    return this.imagesService.replaceImages(
      listingId,
      user.sub,
      dto.imageIds,
      files,
    );
  }

  @Delete(':imageId')
  @ApiOperation({
    summary: 'Delete listing image',
    description: 'Delete one image from listing',
  })
  @ApiParam({
    name: 'imageId',
    description: 'Image UUID',
    example: '51b3c9f2-8456-4d2b-aeb9-7cb2d6a0ef42',
  })
  @ApiResponse({
    status: 200,
    description: 'Image deleted successfully',
    type: DeleteImageResponseDto,
  })
  @ApiResponse({
    status: 403,
    description: 'Forbidden',
    schema: {
      example: {
        code: 'FORBIDDEN',
        message: 'You are not allowed to delete this image',
        statusCode: 403,
      },
    },
  })
  @ApiResponse({
    status: 404,
    description: 'Image not found',
    schema: {
      example: {
        code: 'IMAGE_NOT_FOUND',
        message: 'Image not found',
        statusCode: 404,
      },
    },
  })
  deleteImage(
    @Param('listingId', ParseUUIDPipe) listingId: string,
    @Param('imageId', ParseUUIDPipe) imageId: string,
    @CurrentUser() user: JwtPayload,
    @Req() req: Request,
  ) {
    const ip = getClientIp(req);
    this.logger.warn(
      `DELETE_IMAGE | User: ${user.sub} | Listing: ${listingId} | Image: ${imageId} | IP: ${ip}`,
    );

    return this.imagesService.deleteImage(listingId, imageId, user.sub);
  }
}
