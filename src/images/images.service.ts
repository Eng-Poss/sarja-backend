import { BadRequestException, ForbiddenException, Injectable, NotFoundException } from "@nestjs/common";
import { ListingStatus, Prisma } from "@prisma/client";
import { ErrorCode } from "src/common/errors/error-codes.enum";
import { PrismaService } from "src/prisma/prisma.service";
import { SupabaseStorageService } from "src/storage/supabase-storage.service";


@Injectable()
export class ImagesService{
constructor(
    private readonly prisma:PrismaService,
    private readonly storageService: SupabaseStorageService,
){}


    async uploadImages(
        listingId: string,
        userId: string,
        files: Express.Multer.File[],
    ) {
        if (!files.length) {
        throw new BadRequestException({
            code: ErrorCode.NO_IMAGES_UPLOADED,
            message: 'No images uploaded',
        });
        }
        const listing = await this.prisma.listing.findUnique({
            where: {
            id: listingId,
            },
            include: {
            images: true,
            },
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
        const uploadedImages: Prisma.ListingImageCreateManyInput[] = [];


        for(let i = 0; i < files.length; i++){
        
            const url = await this.storageService.uploadImage(
                files[i]
            );
        
            uploadedImages.push({
                listingId,
                imageUrl: url,
                orderIndex: listing.images.length + i,
            });
        
        }
    
        await this.prisma.listingImage.createMany({
            data: uploadedImages,
        });
        const images = await this.prisma.listingImage.findMany({

            where:{
            listingId
            },
    
            orderBy:{
            orderIndex:'asc'
            }  
        });
        return {
            message: 'Images uploaded successfully',
            data:{
                images
            }
        }
    
    
}async replaceImages(
    listingId: string,
    userId: string,
    imageIds: string[],
    files: Express.Multer.File[],
  ) {
    // يجب أن يكون العدد متساويًا
    if (imageIds.length !== files.length) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_IMAGE_REPLACEMENT,
        message: 'Number of images and files must match',
      });
    }
  
    // جلب الإعلان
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
        message: 'You are not allowed to modify this listing',
      });
    }
  
    if (listing.status === ListingStatus.archived) {
      throw new BadRequestException({
        code: ErrorCode.INVALID_LISTING_STATUS,
        message: 'Archived listing cannot be modified',
      });
    }
  
    // هنا التعريف الصحيح
    const updatedImages: Prisma.ListingImageGetPayload<{
      select: {
        id: true;
        imageUrl: true;
        orderIndex: true;
      };
    }>[] = [];
  
    for (let i = 0; i < imageIds.length; i++) {
      const imageId = imageIds[i];
      const file = files[i];
  
      // الصورة الحالية
      const image = await this.prisma.listingImage.findUnique({
        where: { id: imageId },
      });
  
      if (!image || image.listingId !== listingId) {
        throw new NotFoundException({
          code: ErrorCode.IMAGE_NOT_FOUND,
          message: 'Image not found',
        });
      }
  
      const oldUrl = image.imageUrl;
  
      // رفع الصورة الجديدة
      const newUrl = await this.storageService.uploadImage(file);
  
      // تحديث الرابط فقط
      const updated = await this.prisma.listingImage.update({
        where: { id: imageId },
        data: { imageUrl: newUrl },
        select: {
          id: true,
          imageUrl: true,
          orderIndex: true,
        },
      });
  
      // أضف الصورة المحدثة للمصفوفة
      updatedImages.push(updated);
  
      // حذف القديمة من Supabase
      await this.storageService.deleteImage(oldUrl);
    }
  
    return {
      message: 'Images replaced successfully',
      data: {
        images: updatedImages,
      },
    };
  }


async deleteImage(imageId: string, userId: string) {

    let imageUrl: string | null = null;


    await this.prisma.$transaction(async (tx) => {

        const image = await tx.listingImage.findUnique({
            where: {
                id: imageId,
            },
        });


        if (!image) {
            throw new NotFoundException({
                code: ErrorCode.IMAGE_NOT_FOUND,
                message: 'Image not found',
            });
        }


        const listing = await tx.listing.findUnique({
            where: {
                id: image.listingId,
            },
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


        // حفظ رابط الصورة لحذفها من Supabase بعد نجاح الـ transaction
        imageUrl = image.imageUrl;


        // حذف الصورة من قاعدة البيانات
        await tx.listingImage.delete({
            where: {
                id: image.id,
            },
        });


        // إعادة ترتيب الصور
        const images = await tx.listingImage.findMany({
            where: {
                listingId: listing.id,
            },
            orderBy: {
                orderIndex: 'asc',
            },
        });


        await Promise.all(
            images.map((img, index) => {

                if (img.orderIndex !== index) {

                    return tx.listingImage.update({
                        where: {
                            id: img.id,
                        },
                        data: {
                            orderIndex: index,
                        },
                    });

                }

                return Promise.resolve();

            }),
        );

    });


    // حذف الصورة من Supabase Storage بعد نجاح حذف DB
    if (imageUrl) {
        await this.storageService.deleteImage(imageUrl);
    }


    return {
        message:'Image deleted successfully',
        data:{}
    }
}
}