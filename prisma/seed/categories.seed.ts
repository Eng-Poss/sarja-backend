import { PrismaClient, CategoryType, CategoryLevel } from '@prisma/client';

export async function seedCategories(prisma: PrismaClient) {
    console.log('🏢 جاري إضافة/تحديث تصنيفات العقارات...');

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

    // 3. تفاصيل السكني (تمت الإضافة والتوسيع)
    const residentialDetails = [
        'Apartment',       // شقة
        'House',           // بيت / منزل
        'Villa',           // فيلا
        'Roof',            // سطح / دور
        'Chalet',          // شاليه
        'Compound',        // مجمع سكني
        'Farmhouse',       // مزرعة سكنية
        'Room for Rent'    // غرفة للإيجار
    ];
    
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

    // 5. تفاصيل التجاري (تمت الإضافة والتوسيع)
    const commercialDetails = [
        'Shop',            // محل تجاري
        'Office',          // مكتب
        'Warehouse',       // مستودع
        'Showroom',        // صالة عرض
        'Workshop',        // ورشة / معمل صغير
        'Full Building',   // بناء كامل للبيع
        'Hotel'            // فندق / نزل
    ];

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

    // 6. زراعي وأراضي (المستوى الفرعي)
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

    // 7. تفاصيل الزراعي والأراضي (تمت الإضافة والتوسيع)
    const agriculturalDetails = [
        'Planted',             // أرض زراعية مثمرة
        'Unplanted',           // أرض زراعية غير مثمرة
        'Barren Land',         // أرض بور
        'Reclaimed Land',      // أرض مستصلحة
        'Agricultural Farm',   // مزرعة متكاملة (مع بناء)
        'Industrial Land'      // أرض صناعية / استثمارية
    ];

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

    console.log('🚗 جاري التأكد من تصنيف السيارات الرئيسي...');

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

    console.log('✅ تم إضافة/تحديث التصنيفات بنجاح!');
}