import { Category, CategoryType, Listing, ListingStatus } from "@prisma/client";
import { PrismaService } from "src/prisma/prisma.service";
import { CreateListingDto } from "../dto/create-listing.dto";
import { UpdateListingDto } from "../dto/update-listing.dto";
import { Injectable } from "@nestjs/common";
import { SupabaseStorageService } from "src/storage/supabase-storage.service";

@Injectable()
export class ListingTransactionHelper{
    constructor(
        private readonly prisma : PrismaService,
        private readonly storageService: SupabaseStorageService,
    ){}


        public async createListingTransaction( userId:string, dto:CreateListingDto,category:Category,detailType:CategoryType){
        return this.prisma.$transaction(async(tx) => { 
        
            const listing = await tx.listing.create({
                data: {
                    userId,
                    title: dto.title,
                    description: dto.description,
                    price: dto.price,
                    categoryId: dto.categoryId, // المستوى الأول (مثال: Real Estate)
                    listingType: dto.listingType,
                }
            });
            if (detailType === CategoryType.car) {
                // عزل مصفوفة parts (المهملة حالياً) لمنع أخطاء الـ Type في Prisma
                const { parts, ...carDetailData } = dto.carDetail!;
                
                await tx.carDetail.create({
                    data: {
                        listingId: listing.id,
                        ...carDetailData, // يحتوي على usedPartsDetails كنص حر
                    }
                });
            }
            if (detailType === CategoryType.real_estate) {
                const realEstateDetail = dto.realEstateDetail!;
                
                await tx.realEstateDetail.create({
                    data: {
                        listingId: listing.id,
                        subCategoryId: realEstateDetail.subCategoryId, // المستوى الثالث (مثال: Apartment)
                        ownershipId: realEstateDetail.ownershipId,
                        areaLand: realEstateDetail.areaLand,
                        areaResidential: realEstateDetail.areaResidential, // يُحفظ كـ null تلقائياً إذا لم يُرسل (للأراضي الزراعية)
                        floors: realEstateDetail.floors,
                        rooms: realEstateDetail.rooms,
                        region: realEstateDetail.region,
                        village: realEstateDetail.village,
                        street: realEstateDetail.street,
                        latitude: realEstateDetail.latitude,
                        longitude: realEstateDetail.longitude,
                    }
                });
            }   
            return {
                message: 'Listing created successfully',
                data:{
                    listing: {
                        id: listing.id,
                        title: listing.title,
                        description: listing.description,
                        price: listing.price,
                        status: listing.status,
                    }
                }
            }
            });
        }
    
    
    public async updateListingTransaction(
        listing: Listing,
        dto: UpdateListingDto,
        category: Category | null,
        detailType: CategoryType | null,
        forcePending: boolean = true,
    ) {
        return this.prisma.$transaction(async (tx) => {
    
            const updatedListing = await tx.listing.update({
                where: {
                    id: listing.id,
                },
                data: {
                    title: dto.title,
                    description: dto.description,
                    price: dto.price,
                    listingType: dto.listingType,
                    categoryId: category?.id,
    
                    // أي تعديل يعيد الإعلان للمراجعة
                    status: forcePending ? ListingStatus.pending : listing.status,
                },
            });
    
            // =========================
            // Car Detail
            // =========================
    
            if (detailType === CategoryType.car && dto.carDetail) {
    
                const { parts, ...carDetailData } = dto.carDetail;
    
                await tx.carDetail.update({
                    where: {
                        listingId: listing.id,
                    },
                    data: carDetailData,
                });
    
                if (parts) {
    
                    const car = await tx.carDetail.findUnique({
                        where: {
                            listingId: listing.id,
                        },
                        select: {
                            id: true,
                        },
                    });
    
                    if (car) {
    
                        await tx.carPart.deleteMany({
                            where: {
                                carDetailId: car.id,
                            },
                        });
    

                    }
                }
            }
    
            // =========================
            // Real Estate Detail
            // =========================
    
            if (
                detailType === CategoryType.real_estate &&
                dto.realEstateDetail
            ) {
    
                await tx.realEstateDetail.update({
                    where: {
                        listingId: listing.id,
                    },
                    data: dto.realEstateDetail,
                });
            }
    
            return {
                    message: forcePending 
                    ? "Listing updated successfully and submitted for review" 
                    : "Listing updated successfully by admin",
                data: {
                    listing: {
                        id: updatedListing.id,
                        title: updatedListing.title,
                        description: updatedListing.description,
                        price: updatedListing.price,
                        listingType: updatedListing.listingType,
                        status: updatedListing.status,
                        categoryId: updatedListing.categoryId,
                    },
                },
            };
        });
    }
    async deleteListingTransaction(listing: Listing) {
        // 🔥 الخطوة أ: جلب روابط الصور قبل الحذف (نفس منطقك في deleteImage ولكن للكل)
        const images = await this.prisma.listingImage.findMany({
            where: { listingId: listing.id },
            select: { imageUrl: true },
        });
        const imageUrls = images.map(img => img.imageUrl);

        // 🔥 الخطوة ب: حذف البيانات من قاعدة البيانات في Transaction (كودك الأصلي الصحيح)
        await this.prisma.$transaction(async (tx) => {
            // حذف قطع السيارة
            const carDetail = await tx.carDetail.findUnique({
                where: { listingId: listing.id },
                select: { id: true },
            });
    
            if (carDetail) {
                await tx.carPart.deleteMany({ where: { carDetailId: carDetail.id } });
                await tx.carDetail.delete({ where: { listingId: listing.id } });
            }
    
            // حذف تفاصيل العقار
            await tx.realEstateDetail.deleteMany({ where: { listingId: listing.id } });
    
            // حذف سجلات الصور من قاعدة البيانات
            await tx.listingImage.deleteMany({ where: { listingId: listing.id } });
    
            // حذف الإعلان
            await tx.listing.delete({ where: { id: listing.id } });
        });

        // 🔥 الخطوة ج: حذف الصور من Supabase Storage بعد نجاح حذف قاعدة البيانات
        // نستخدم Promise.all بدون await هنا حتى لا نبطئ رد الـ API للمستخدم، فالحذف من التخزين يمكن أن يتم في الخلفية بأمان
        if (imageUrls.length > 0) {
            Promise.all(
                imageUrls.map(url => 
                    this.storageService.deleteImage(url).catch(err => {
                        console.error(`فشل حذف الصورة من Supabase: ${url}`, err);
                    })
                )
            );
        }

        return { 
            message: "Listing and associated images deleted successfully" 
        };
    }
}
