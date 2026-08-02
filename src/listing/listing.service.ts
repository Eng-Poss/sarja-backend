import { BadRequestException, Injectable, NotFoundException } from "@nestjs/common";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateListingDto } from "./dto/create-listing.dto";
import { Category, CategoryType, ListingStatus, Prisma } from "@prisma/client";
import { ErrorCode } from "src/common/errors/error-codes.enum";
import { UpdateListingDto,} from "./dto/update-listing.dto";
import { ListingTransactionHelper } from "./helpers/listing-transaction.helper";
import { ListingValidationHelper } from "./helpers/listing-validation.helper";
import { GetListingsDto } from "./dto/get-listing.dto";
import { ListingStatusHelper } from "./helpers/listing-status.helper";
import { GetAdminListingsDto } from "./dto/get-admin-listing.dto";
import { SupabaseStorageService } from "src/storage/supabase-storage.service";
import { GetPublicRealEstateDto } from "./dto/get-public-real-estate.dto";
import { GetPublicCarDto } from "./dto/get-public-car.dto";


@Injectable()
export class ListingService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly validationHelper: ListingValidationHelper,
        private readonly transactionHelper: ListingTransactionHelper,
        private readonly statusHelper: ListingStatusHelper,
        private readonly storageService: SupabaseStorageService,
    ){}


    // async createListing(
    //     userId: string,
    //     dto: CreateListingDto,

    // ){
    //     await this.validationHelper.validateUser(userId);
    //     const detailType = this.validationHelper.validateDetailType(dto);
    //     const category = await this.validationHelper.validateCategory(dto.categoryId, detailType);
    //     if(detailType === CategoryType.real_estate){
    //         await this.validationHelper.validateSubCategory(category,dto.realEstateDetail?.subCategoryId,);
    //     }
    //     await this.validationHelper.validateOwnershipStatus(
    //         dto.realEstateDetail?.ownershipId,
    //     );
    //     return this.transactionHelper.createListingTransaction(userId,dto,category,detailType);
    // }

    

    async createListingWithImages(
        userId: string,
        dto: CreateListingDto,
        files?: Express.Multer.File[],
    ) {
        // 1. التحقق من صحة البيانات (نفس منطقك الأصلي 100%)
        await this.validationHelper.validateUser(userId);
        const detailType = this.validationHelper.validateDetailType(dto);
        const category = await this.validationHelper.validateCategory(dto.categoryId, detailType);
        
        if (detailType === CategoryType.real_estate) {
            await this.validationHelper.validateSubCategory(category, dto.realEstateDetail?.subCategoryId);
        }
        await this.validationHelper.validateOwnershipStatus(dto.realEstateDetail?.ownershipId);

        // 2. إنشاء الإعلان في قاعدة البيانات (باستخدام الـ Helper الموجود لديك)
        const result = await this.transactionHelper.createListingTransaction(userId, dto, category, detailType);
        const listingId = result.data.listing.id;

        // 3. إذا كان هناك صور مرفقة، قم برفعها وربطها
        if (files && files.length > 0) {
            if (files.length > 20) {
                throw new BadRequestException({
                    code: ErrorCode.MAX_IMAGES_REACHED,
                    message: 'Maximum number of images is 20',
                });
            }

            // رفع الصور بالتوازي لأداء عالي
            const uploadedImagesData = await Promise.all(
                files.map(async (file, index) => {
                    const imageUrl = await this.storageService.uploadImage(file);
                    return {
                        listingId,
                        imageUrl,
                        orderIndex: index, // البدء من 0
                    };
                })
            );

            // حفظ روابط الصور في قاعدة البيانات
            await this.prisma.listingImage.createMany({
                data: uploadedImagesData,
            });
        }

        return {
            message: files?.length ? 'Listing and images created successfully' : 'Listing created successfully',
            data: result.data,
        };
    }
    
    async updateListing(
        id: string,
        userId: string,
        dto: UpdateListingDto,
    ) {
        const listing = await this.prisma.listing.findUnique({
            where: { id },
        });
    
        if (!listing) {
            throw new NotFoundException({
                code: ErrorCode.LISTING_NOT_FOUND,
                message: "Listing not found",
            });
        }
    
        if (listing.userId !== userId) {
            throw new BadRequestException({
                code: ErrorCode.INSUFFICIENT_PERMISSIONS,
                message: "You are not allowed to edit this listing",
            });
        }
    
        this.validationHelper.validateEditableStatus(listing.status);
    
        const detailType = this.validationHelper.validateUpdateDetailType(dto);
    
        let category: Category | null = null;
    
        if (detailType && dto.categoryId) {
            category = await this.validationHelper.validateCategory(
                dto.categoryId,
                detailType,
            );
    
            if (detailType === CategoryType.real_estate) {
                await this.validationHelper.validateSubCategory(category,dto.realEstateDetail?.subCategoryId,);
            }
        }
        await this.validationHelper.validateOwnershipStatus(
            dto.realEstateDetail?.ownershipId,
        );
    
        return this.transactionHelper.updateListingTransaction(
            listing,
            dto,
            category,
            detailType,
            true
        );
    }

    async deleteListing(id: string, userId: string) {

        const listing = await this.prisma.listing.findUnique({
            where: { id },
        });
    
        if (!listing) {
            throw new NotFoundException({
                code: ErrorCode.LISTING_NOT_FOUND,
                message: "Listing not found",
            });
        }
    
        if (listing.userId !== userId) {
            throw new BadRequestException({
                code: ErrorCode.INSUFFICIENT_PERMISSIONS,
                message: "You are not allowed to delete this listing",
            });
        }
    
        return this.transactionHelper.deleteListingTransaction(listing);

    }    async getAdminListingsByType(
        type: 'real_estate' | 'car',
        query: any, // استخدمنا any هنا لتجنب أخطاء TypeScript إذا كنت تمرر الـ DTOs الجديدة المنفصلة (GetAdminCarListingsDto أو GetAdminRealEstateListingsDto)
    ) {
        const where: Prisma.ListingWhereInput = {
            category: {
                type,
            },
        };

        // 1. فلترة حسب الحالة (Status)
        if (query.status) {
            where.status = query.status;
        }

        // 2. 🔥 فلترة حسب التمييز (Featured) - هذا هو الإصلاح الجذري للمشكلة
        if (query.isFeatured !== undefined) {
            where.isFeatured = query.isFeatured === 'true' || query.isFeatured === true;
        }

        // 3. 🔥 فلترة حسب الحجز (Reserved)
        if (query.isReserved !== undefined) {
            where.isReserved = query.isReserved === 'true' || query.isReserved === true;
        }

        // 4. البحث في العنوان أو الوصف
        if (query.search) {
            where.OR = [
                { title: { contains: query.search, mode: 'insensitive' } },
                { description: { contains: query.search, mode: 'insensitive' } },
            ];
        }

        const listings = await this.prisma.listing.findMany({
            where,
            include: {
                category: true,
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                    },
                },
                images: {
                    orderBy: {
                        orderIndex: 'asc',
                    },
                    take: 1, 
                },
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return {
            message: "Listings fetched successfully",
            data: {
                listings: listings.map((listing) => this.addThumbnail(listing)),
            },
        };
    }
    async getRealEstateListings(query: GetPublicRealEstateDto) {
        return this.getAllListings({
          ...query,
          categoryType: 'real_estate',
        } as any);
      }
      
      async getCarListings(query: GetPublicCarDto) {
        return this.getAllListings({
          ...query,
          categoryType: 'car',
        } as any);
      }

    async getMyListings(userId: string) {

        const listings = await this.prisma.listing.findMany({
            where: {
                userId,
            },
            include: {
                images: {
                    orderBy: {
                        orderIndex: 'asc',
                    },
                },
                carDetail: true,
                realEstateDetail: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });
    
        return {
            message:"User listings fetched successfully",
            data: {
                listings: listings.map((listing) => ({
                    ...listing,
                    thumbnail: listing.images?.[0]?.imageUrl || null,
                })),
            },
        };
    }
    async getListingById(id: string) {

        const listing = await this.prisma.listing.findUnique({
            where: {
                id,
            },
            include: {
                images: {
                    orderBy: {
                        orderIndex: 'asc',
                    },
                },
                category: true,
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        lastName: true,
                        phone: true,
                    },
                },
                carDetail: {
                    include: {
                        parts: true,
                    },
                },
                realEstateDetail: true,
            },
        });
    
        if (!listing) {
            throw new NotFoundException({
                code: ErrorCode.LISTING_NOT_FOUND,
                message: "Listing not found",
            });
        }
        const listingWithThumbnail = {
            ...listing,
            thumbnail: listing.images?.[0]?.imageUrl || null,
        };
        return {
            data: {
                listing: listingWithThumbnail,
            },
        };
    }
    async getAllListings(dto: GetListingsDto) {

        const where: Prisma.ListingWhereInput = {};
    
        // حالياً نعرض فقط الإعلانات المقبولة
        where.status = ListingStatus.approved;
        
        if (
            dto.ownershipId ||
            dto.minArea ||
            dto.maxArea ||
            dto.region ||
            dto.village
        ) {
            where.realEstateDetail = {
                ...(dto.ownershipId && {
                    ownershipId: dto.ownershipId,
                }),
        
                ...(dto.minArea && {
                    areaResidential: {
                        gte: dto.minArea,
                    },
                }),
        
                ...(dto.maxArea && {
                    areaResidential: {
                        lte: dto.maxArea,
                    },
                }),
        
                ...(dto.region && {
                    region: {
                        contains: dto.region,
                        mode: 'insensitive',
                    },
                }),
        
                ...(dto.village && {
                    village: {
                        contains: dto.village,
                        mode: 'insensitive',
                    },
                }),
            };
        }
        if (
            dto.company ||
            dto.model ||
            dto.minYear ||
            dto.maxYear ||
            dto.transmission ||
            dto.carClass ||
            dto.mechanicalCondition ||
            dto.registrationType
        ) {
        
            where.carDetail = {
        
                ...(dto.company && {
                    company: {
                        contains: dto.company,
                        mode: 'insensitive',
                    },
                }),
        
                ...(dto.model && {
                    model: {
                        contains: dto.model,
                        mode: 'insensitive',
                    },
                }),
        
                ...(dto.minYear && {
                    year: {
                        gte: dto.minYear,
                    },
                }),
        
                ...(dto.maxYear && {
                    year: {
                        lte: dto.maxYear,
                    },
                }),
        
                ...(dto.transmission && {
                    transmission: dto.transmission,
                }),
        
                ...(dto.carClass && {
                    carClass: {
                        contains: dto.carClass,
                        mode: 'insensitive',
                    },
                }),
        
                ...(dto.mechanicalCondition && {
                    mechanicalCondition: dto.mechanicalCondition,
                }),
        
                ...(dto.registrationType && {
                    registrationType: dto.registrationType,
                }),
        
            };
        
        }
        
        if (dto.categoryId) {
            where.categoryId = dto.categoryId;
        }
    
        if (dto.listingType) {
            where.listingType = dto.listingType;
        }
        if(dto.isFeatured !== undefined){
            where.isFeatured = dto.isFeatured === 'true';
        }
    
        if (dto.minPrice || dto.maxPrice) {
    
            where.price = {};
    
            if (dto.minPrice) {
                where.price.gte = dto.minPrice;
            }
    
            if (dto.maxPrice) {
                where.price.lte = dto.maxPrice;
            }
        }
    
        if (dto.search) {
    
            where.OR = [
                {
                    title: {
                        contains: dto.search,
                        mode: 'insensitive',
                    },
                },
                {
                    description: {
                        contains: dto.search,
                        mode: 'insensitive',
                    },
                },
            ];
        }
        
        const skip = (dto.page - 1) * dto.limit;
    
        const [listings, total] = await this.prisma.$transaction([
    
            this.prisma.listing.findMany({
    
                where,
    
                skip,
    
                take: dto.limit,
    
                orderBy: {
                    createdAt: 'desc',
                },
    
                include: {
    
                    images: {
                        orderBy: {
                            orderIndex: 'asc',
                        },
                        take: 1,
                    },
    
                    category: true,
    
                    carDetail: {
                        include: {
                            parts: true,
                        },
                    },
    
                    realEstateDetail: true,
    
                    user: {
                        select: {
                            id: true,
                            firstName: true,
                            lastName: true,
                            phone: true,
                        },
                    },
    
                },
    
            }),
    
            this.prisma.listing.count({
                where,
            }),
    
        ]);
        const listingsWithThumbnail = listings.map((listing) =>
            this.addThumbnail(listing)
        );
        return {
    
            data: {
    
                listings: listingsWithThumbnail,
    
                pagination: {
    
                    total,
    
                    page: dto.page,
    
                    limit: dto.limit,
    
                    totalPages: Math.ceil(total / dto.limit),
    
                },
    
            },
    
        };
    }
    async submitListing(
        id: string,
        userId: string,
    ) {
        return this.statusHelper.submitListing(
            id,
            userId,
        );
    }
    async approveListing(id: string, userId: string) {


    
        return this.statusHelper.approveListing(
            id,
        );
    } 
    async rejectListing(id: string) {
        return this.statusHelper.rejectListing(id);
    }
    
    async archiveListing(id: string) {
        return this.statusHelper.archiveListing(id);
    }
    async featureListing(id: string) {
        return this.statusHelper.featureListing(id);
    }
    async reserveListing(id: string) {
        return this.statusHelper.reserveListing(id);
    }
    async getAdminListings(query: GetAdminListingsDto) {
        const where: Prisma.ListingWhereInput = {};

        if (query.status) {
            where.status = query.status;
        }

        if (query.isFeatured !== undefined) {
            where.isFeatured = query.isFeatured === 'true';
        }

        if (query.isReserved !== undefined) {
            where.isReserved = query.isReserved === 'true';
        }

        if (query.search) {
            where.OR = [
                {
                    title: {
                        contains: query.search,
                        mode: 'insensitive',
                    },
                },
                {
                    description: {
                        contains: query.search,
                        mode: 'insensitive',
                    },
                },
            ];
        }

        const listings = await this.prisma.listing.findMany({
            where,
            include: {
                user: {
                    select: {
                        id: true,
                        firstName: true,
                        middleName: true,
                        lastName: true,
                        phone: true,
                        location: true,
                        role: true,
                        status: true,
                    },
                },
                category: true,
                images: {
                    orderBy: {
                        orderIndex: 'asc',
                    },
                    take: 1, 
                },
                carDetail: {
                    include: {
                        parts: true,
                    },
                },
                realEstateDetail: true,
            },
            orderBy: {
                createdAt: 'desc',
            },
        });

        return {
            message: "Listings fetched successfully",
            data: {
                listings: listings.map((listing) => this.addThumbnail(listing)),
            },
        };
    }

    // private addThumbnail(listing: any) {

        
    //     return {
    //         ...listing,
    
    //         thumbnail:
    //             listing.images?.length > 0
    //                 ? [...listing.images]
    //                     .sort(
    //                         (a,b)=>a.orderIndex-b.orderIndex
    //                     )[0]
    //                     .imageUrl
    //                 : null,
    //     };
    // }
    private addThumbnail(listing: any) {
        const { images, ...restOfListing } = listing;
        
        return {
            ...restOfListing,
            thumbnail: images?.[0]?.imageUrl || null,
        };
    }

        async restoreListing(id: string) {
            return this.statusHelper.restoreListing(id);
        }
    
        async adminDeleteListing(id: string) {
            const listing = await this.prisma.listing.findUnique({
                where: { id },
            });
    
            if (!listing) {
                throw new NotFoundException({
                    code: ErrorCode.LISTING_NOT_FOUND,
                    message: "Listing not found",
                });
            }
    
            return this.transactionHelper.deleteListingTransaction(listing);
        }

    async adminUpdateListing(
        id: string,
        adminId: string,
        dto: UpdateListingDto,
    ) {
        const listing = await this.prisma.listing.findUnique({
            where: { id },
        });

        if (!listing) {
            throw new NotFoundException({
                code: ErrorCode.LISTING_NOT_FOUND,
                message: "Listing not found",
            });
        }

        // التحقق من حالة الإعلان (يمكن تعديل الإعلانات المقبولة والمرفوضة فقط، وليس المؤرشفة)
        if (listing.status === ListingStatus.archived) {
            throw new BadRequestException({
                code: "INVALID_LISTING_STATUS",
                message: "Cannot edit an archived listing. Restore it first.",
            });
        }

        const detailType = this.validationHelper.validateUpdateDetailType(dto);

        let category: Category | null = null;

        if (detailType && dto.categoryId) {
            category = await this.validationHelper.validateCategory(
                dto.categoryId,
                detailType,
            );

            if (detailType === CategoryType.real_estate) {
                await this.validationHelper.validateSubCategory(
                    category,
                    dto.realEstateDetail?.subCategoryId,
                );
            }
        }

        await this.validationHelper.validateOwnershipStatus(
            dto.realEstateDetail?.ownershipId,
        );

        return this.transactionHelper.updateListingTransaction(
            listing,
            dto,
            category,
            detailType,
            false
        );
    }
}
