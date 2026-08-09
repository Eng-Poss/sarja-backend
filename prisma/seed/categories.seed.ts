import { PrismaClient, CategoryType, CategoryLevel } from '@prisma/client';

export async function seedCategories(prisma: PrismaClient) {
    console.log('🏢 جاري إضافة تصنيفات العقارات...');

    // 1. العقارات (المستوى الرئيسي - parentId = null)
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

    // 4. تجاري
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

    // 6. زراعي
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

    console.log('🚗 جاري إضافة تصنيفات السيارات...');

    // 8. السيارات (المستوى الرئيسي - parentId = null)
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

    // 9. ماركات السيارات
    const carBrands = ['Toyota', 'Hyundai', 'Kia', 'BMW', 'Mercedes-Benz', 'Nissan', 'Suzuki'];
    for (const name of carBrands) {
        const exists = await prisma.category.findFirst({
            where: { name, parentId: carsMain.id },
        });

        if (!exists) {
            await prisma.category.create({
                data: {
                    name,
                    type: CategoryType.car,
                    level: CategoryLevel.sub,
                    parentId: carsMain.id,
                },
            });
        }
    }

    console.log('✅ تم إضافة التصنيفات بنجاح!');
}