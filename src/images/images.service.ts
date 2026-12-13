import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  Logger,
  NotFoundException,
} from '@nestjs/common';
import { ListingStatus, Prisma } from '@prisma/client';
import { ErrorCode } from 'src/common/errors/error-codes.enum';
import { validateImageBuffer } from 'src/common/utils/image-validation.util';
import { PrismaService } from 'src/prisma/prisma.service';
import { SupabaseStorageService } from 'src/storage/supabase-storage.service';

@Injectable()
export class ImagesService {
  private readonly logger = new Logger(ImagesService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: SupabaseStorageService,
  ) {}

  async uploadImages(
    listingId: string,
    userId: string,
    files: Express.Multer.File[],
  ) {
    if (!files || files.length === 0) {
      throw new BadRequestException({
        code: ErrorCode.NO_IMAGES_UPLOADED,
        message: 'No images uploaded',
      });
    }

    for (const file of files) {
      validateImageBuffer(file);
    }

    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
      include: { images: true },
    });
    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }
    if (listing.userId !== userId) {
      throw new ForbiddenException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'You are not allowed to upload images to this listing',
      });
    }
    if (listing.status === ListingStatus.archived) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_STATUS,
        message: 'Archived listing cannot be modified',
      });
    }

    const remaining = 20 - listing.images.length;
    if (remaining <= 0) {
      throw new BadRequestException({
        code: ErrorCode.MAX_IMAGES_REACHED,
        message: 'Maximum number of images reached',
      });
    }
    if (files.length > remaining) {
      throw new BadRequestException({
        code: ErrorCode.MAX_IMAGES_REACHED,
        message: `Only ${remaining} image(s) can be uploaded`,
      });
    }

    const uploadedUrls: string[] = [];
    try {
      for (const file of files) {
        const url = await this.storageService.uploadImage(file);
        uploadedUrls.push(url);
      }

      const images = await this.prisma.$transaction(async (tx) => {
        await tx.$queryRaw`SELECT id FROM listings WHERE id = ${listingId} FOR UPDATE`;

        const currentImages = await tx.listingImage.findMany({
          where: { listingId },
          orderBy: { orderIndex: 'asc' },
          select: { orderIndex: true },
        });

        const currentRemaining = 20 - currentImages.length;
        if (uploadedUrls.length > currentRemaining) {
          throw new BadRequestException({
            code: ErrorCode.MAX_IMAGES_REACHED,
            message:
              currentRemaining <= 0
                ? 'Maximum number of images reached'
                : `Only ${currentRemaining} image(s) can be uploaded`,
          });
        }

        const startOrder =
          currentImages.length > 0
            ? currentImages[currentImages.length - 1].orderIndex + 1
            : 0;

        const data: Prisma.ListingImageCreateManyInput[] = uploadedUrls.map(
          (url, i) => ({
            listingId,
            imageUrl: url,
            orderIndex: startOrder + i,
          }),
        );

        await tx.listingImage.createMany({ data });

        return tx.listingImage.findMany({
          where: { listingId },
          orderBy: { orderIndex: 'asc' },
        });
      });

      return {
        message: 'Images uploaded successfully',
        data: { images },
      };
    } catch (error) {
      await this.cleanupUploadedUrls(uploadedUrls);
      throw error;
    }
  }

  async replaceImages(
    listingId: string,
    userId: string,
    imageIds: string[],
    files: Express.Multer.File[],
  ) {
    if (!files || files.length === 0 || imageIds.length !== files.length) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_IMAGE_REPLACEMENT,
        message: 'Number of images and files must match',
      });
    }

    if (new Set(imageIds).size !== imageIds.length) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_IMAGE_REPLACEMENT,
        message: 'Duplicate imageIds are not allowed',
      });
    }

    for (const file of files) {
      validateImageBuffer(file);
    }

    const listing = await this.prisma.listing.findUnique({
      where: { id: listingId },
    });

    if (!listing) {
      throw new NotFoundException({
        code: ErrorCode.LISTING_NOT_FOUND,
        message: 'Listing not found',
      });
    }

    if (listing.userId !== userId) {
      throw new ForbiddenException({
        code: ErrorCode.INSUFFICIENT_PERMISSIONS,
        message: 'You are not allowed to modify this listing',
      });
    }

    if (listing.status === ListingStatus.archived) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_STATUS,
        message: 'Archived listing cannot be modified',
      });
    }

    const existingImages = await this.prisma.listingImage.findMany({
      where: { id: { in: imageIds }, listingId },
    });

    const imageById = new Map(existingImages.map((img) => [img.id, img]));
    for (const imageId of imageIds) {
      if (!imageById.has(imageId)) {
        throw new NotFoundException({
          code: ErrorCode.IMAGE_NOT_FOUND,
          message: 'Image not found',
        });
      }
    }

    const newlyUploadedUrls: string[] = [];
    const oldUrlsToDelete: string[] = [];

    try {
      for (const file of files) {
        const newUrl = await this.storageService.uploadImage(file);
        newlyUploadedUrls.push(newUrl);
      }

      const updatedImages = await this.prisma.$transaction(async (tx) => {
        const results: Array<{
          id: string;
          imageUrl: string;
          orderIndex: number;
        }> = [];

        for (let i = 0; i < imageIds.length; i++) {
          const imageId = imageIds[i];
          const existing = imageById.get(imageId)!;
          oldUrlsToDelete.push(existing.imageUrl);

          const updated = await tx.listingImage.update({
            where: { id: imageId },
            data: { imageUrl: newlyUploadedUrls[i] },
            select: {
              id: true,
              imageUrl: true,
              orderIndex: true,
            },
          });
          results.push(updated);
        }

        return results;
      });

      await this.cleanupUploadedUrls(oldUrlsToDelete);

      return {
        message: 'Images replaced successfully',
        data: { images: updatedImages },
      };
    } catch (error) {
      await this.cleanupUploadedUrls(newlyUploadedUrls);
      throw error;
    }
  }

  async deleteImage(listingId: string, imageId: string, userId: string) {
    let imageUrl: string | null = null;

    await this.prisma.$transaction(async (tx) => {
      const image = await tx.listingImage.findUnique({
        where: { id: imageId },
      });

      if (!image || image.listingId !== listingId) {
        throw new NotFoundException({
          code: ErrorCode.IMAGE_NOT_FOUND,
          message: 'Image not found',
        });
      }

      const listing = await tx.listing.findUnique({
        where: { id: image.listingId },
      });

      if (!listing) {
        throw new NotFoundException({
          code: ErrorCode.LISTING_NOT_FOUND,
          message: 'Listing not found',
        });
      }

      if (listing.userId !== userId) {
        throw new ForbiddenException({
          code: ErrorCode.INSUFFICIENT_PERMISSIONS,
          message: 'You are not allowed to delete this image',
        });
      }

      imageUrl = image.imageUrl;

      await tx.listingImage.delete({
        where: { id: image.id },
      });

      const images = await tx.listingImage.findMany({
        where: { listingId: listing.id },
        orderBy: { orderIndex: 'asc' },
      });

      await Promise.all(
        images.map((img, index) => {
          if (img.orderIndex !== index) {
            return tx.listingImage.update({
              where: { id: img.id },
              data: { orderIndex: index },
            });
          }

          return Promise.resolve();
        }),
      );
    });

    if (imageUrl) {
      await this.cleanupUploadedUrls([imageUrl]);
    }

    return {
      message: 'Image deleted successfully',
      data: {},
    };
  }

  private async cleanupUploadedUrls(urls: string[]): Promise<void> {
    if (urls.length === 0) return;
    await Promise.allSettled(
      urls.map((url) =>
        this.storageService.deleteImage(url).catch((err: unknown) => {
          this.logger.warn(
            `Failed to delete image from storage: ${url} | ${err instanceof Error ? err.message : String(err)}`,
          );
        }),
      ),
    );
  }
}
