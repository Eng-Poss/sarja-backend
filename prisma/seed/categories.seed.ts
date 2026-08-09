import { PrismaClient, CategoryType, CategoryLevel } from '@prisma/client';

export async function seedCategories(prisma: PrismaClient) {
    console.log('🏢 جاري إضافة تصنيفات العقارات...');

    // 1. العقارات (المستوى الرئيسي)
    let realEstateMain = await prisma.category.findFirst({
        where: { name: 'Real Estate', parentId: null },
    });

    if (!realEstateMain) {
        realEstateMain = await prisma.category.create({
            data: {
                name: 'Real Estate',
                type: CategoryType.real_estate,
                level: CategoryLevel.main,
            },
        });
    }

    // 2. سكني (المستوى الفرعي)
    let residentialSub = await prisma.category.findFirst({
        where: { name: 'Residential', parentId: realEstateMain.id },
    });

    if (!residentialSub) {
        residentialSub = await prisma.category.create({
            data: {
                name: 'Residential',
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
                parentId: realEstateMain.id,
            },
        });
    }

    // 3. تفاصيل السكني
    const residentialDetails = ['Apartment', 'House', 'Villa', 'Roof'];
    for (const name of residentialDetails) {
        const exists = await prisma.category.findFirst({
            where: { name, parentId: residentialSub.id },
        });

        if (!exists) {
            await prisma.category.create({
                data: {
                    name,
                    type: CategoryType.real_estate,
                    level: CategoryLevel.detail,
                    parentId: residentialSub.id,
                },
            });
        }
    }

    // 4. تجاري (المستوى الفرعي)
    let commercialSub = await prisma.category.findFirst({
        where: { name: 'Commercial', parentId: realEstateMain.id },
    });

    if (!commercialSub) {
        commercialSub = await prisma.category.create({
            data: {
                name: 'Commercial',
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
                parentId: realEstateMain.id,
            },
        });
    }

    // 5. تفاصيل التجاري
    const commercialDetails = ['Shop', 'Office', 'Warehouse'];
    for (const name of commercialDetails) {
        const exists = await prisma.category.findFirst({
            where: { name, parentId: commercialSub.id },
        });

        if (!exists) {
            await prisma.category.create({
                data: {
                    name,
                    type: CategoryType.real_estate,
                    level: CategoryLevel.detail,
                    parentId: commercialSub.id,
                },
            });
        }
    }

    // 6. زراعي (المستوى الفرعي)
    let agriculturalSub = await prisma.category.findFirst({
        where: { name: 'Agricultural', parentId: realEstateMain.id },
    });

    if (!agriculturalSub) {
        agriculturalSub = await prisma.category.create({
            data: {
                name: 'Agricultural',
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
                parentId: realEstateMain.id,
            },
        });
    }

    // 7. تفاصيل الزراعي
    const agriculturalDetails = ['Planted', 'Unplanted', 'Barren Land', 'Reclaimed Land'];
    for (const name of agriculturalDetails) {
        const exists = await prisma.category.findFirst({
            where: { name, parentId: agriculturalSub.id },
        });

        if (!exists) {
            await prisma.category.create({
                data: {
                    name,
                    type: CategoryType.real_estate,
                    level: CategoryLevel.detail,
                    parentId: agriculturalSub.id,
                },
            });
        }
    }

    console.log('🚗 جاري إضافة تصنيف السيارات الرئيسي...');

    // 8. السيارات (المستوى الرئيسي فقط)
    let carsMain = await prisma.category.findFirst({
        where: { name: 'Cars', parentId: null },
    });

    if (!carsMain) {
        carsMain = await prisma.category.create({
            data: {
                name: 'Cars',
                type: CategoryType.car,
                level: CategoryLevel.main,
            },
        });
    }

    // ✅ تم حذف حلقة ماركات السيارات (carBrands) تماماً من هنا

    console.log('✅ تم إضافة التصنيفات بنجاح! (ملاحظة: ماركات السيارات تُرسل كنص String وليست تصنيفات)');
}