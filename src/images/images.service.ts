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
    
    
}
async updateImages(
    listingId: string,
    userId: string,
    files: Express.Multer.File[],
) {
    // 1. التحقق من وجود ملفات جديدة
    if (!files || files.length === 0) {
        throw new BadRequestException({
            code: ErrorCode.NO_IMAGES_UPLOADED,
            message: 'No images provided to update',
        });
    }

    // 2. التحقق من الحد الأقصى للصور (استبدال كلي، لذا نتحقق أن الجديد لا يتجاوز 20)
    if (files.length > 20) {
        throw new BadRequestException({
            code: ErrorCode.MAX_IMAGES_REACHED,
            message: 'Maximum number of images is 20',
        });
    }

    // 3. جلب الإعلان والصور الحالية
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

    // حفظ روابط الصور القديمة لحذفها من Supabase لاحقاً
    const oldImageUrls = listing.images.map((img) => img.imageUrl);

    // 4. رفع الصور الجديدة إلى Supabase Storage
    const newImageUrls = await Promise.all(
        files.map((file) => this.storageService.uploadImage(file))
    );

    const newImagesData = newImageUrls.map((url, index) => ({
        listingId,
        imageUrl: url,
        orderIndex: index, // نبدأ الترتيب من 0 للصورة الجديدة الأولى
    }));

    // 5. تحديث قاعدة البيانات في Transaction (حذف القديم وإضافة الجديد)
    await this.prisma.$transaction(async (tx) => {
        // حذف الصور القديمة من قاعدة البيانات
        await tx.listingImage.deleteMany({
            where: { listingId },
        });

        // إضافة الصور الجديدة
        await tx.listingImage.createMany({
            data: newImagesData,
        });
    });

    // 6. حذف الصور القديمة من Supabase Storage في الخلفية (لا ننتظرها حتى لا نبطئ الرد)
    Promise.all(
        oldImageUrls.map((url) =>
            this.storageService.deleteImage(url).catch((err) => {
                console.error(`Failed to delete old image from storage: ${url}`, err);
            })
        )
    );

    // 7. جلب الصور المحدثة لإرجاعها للمستخدم
    const updatedImages = await this.prisma.listingImage.findMany({
        where: { listingId },
        orderBy: { orderIndex: 'asc' },
        select: {
            id: true,
            imageUrl: true,
            orderIndex: true,
        },
    });

    return {
        message: 'Images updated successfully',
        data: { images: updatedImages },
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