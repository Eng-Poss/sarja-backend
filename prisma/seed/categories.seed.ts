import {
    PrismaClient,
    CategoryType,
    CategoryLevel,
} from '@prisma/client';

const prisma = new PrismaClient();

export async function seedCategories() {
    console.log('Starting database seeding...');

    // =========================================================================
    // 1. Real Estate Categories (عقارات)
    // =========================================================================
    console.log('Seeding Real Estate categories...');

    const realEstateMain = await prisma.category.upsert({
        where: { parentId_name: { parentId: '', name: 'Real Estate' } }, // ملاحظة: تأكد من أن الـ Schema يدعم هذا الـ unique أو استخدم findFirst
        update: {},
        create: {
            name: 'Real Estate',
            type: CategoryType.real_estate,
            level: CategoryLevel.main,
        },
    });

    // --- أ. سكني (Residential) ---
    const residentialSub = await prisma.category.upsert({
        where: { parentId_name: { parentId: realEstateMain.id, name: 'Residential' } },
        update: {},
        create: {
            name: 'Residential',
            type: CategoryType.real_estate,
            level: CategoryLevel.sub,
            parentId: realEstateMain.id,
        },
    });

    const residentialDetails = ['Apartment', 'House', 'Villa', 'Roof'];
    for (const name of residentialDetails) {
        await prisma.category.upsert({
            where: { parentId_name: { parentId: residentialSub.id, name } },
            update: {},
            create: {
                name,
                type: CategoryType.real_estate,
                level: CategoryLevel.detail,
                parentId: residentialSub.id,
            },
        });
    }

    // --- ب. تجاري (Commercial) ---
    const commercialSub = await prisma.category.upsert({
        where: { parentId_name: { parentId: realEstateMain.id, name: 'Commercial' } },
        update: {},
        create: {
            name: 'Commercial',
            type: CategoryType.real_estate,
            level: CategoryLevel.sub,
            parentId: realEstateMain.id,
        },
    });

    const commercialDetails = ['Shop', 'Office', 'Warehouse'];
    for (const name of commercialDetails) {
        await prisma.category.upsert({
            where: { parentId_name: { parentId: commercialSub.id, name } },
            update: {},
            create: {
                name,
                type: CategoryType.real_estate,
                level: CategoryLevel.detail,
                parentId: commercialSub.id,
            },
        });
    }

    // --- ج. زراعي (Agricultural) ---
    const agriculturalSub = await prisma.category.upsert({
        where: { parentId_name: { parentId: realEstateMain.id, name: 'Agricultural' } },
        update: {},
        create: {
            name: 'Agricultural',
            type: CategoryType.real_estate,
            level: CategoryLevel.sub,
            parentId: realEstateMain.id,
        },
    });

    const agriculturalDetails = ['Planted', 'Unplanted', 'Barren Land', 'Reclaimed Land'];
    for (const name of agriculturalDetails) {
        await prisma.category.upsert({
            where: { parentId_name: { parentId: agriculturalSub.id, name } },
            update: {},
            create: {
                name,
                type: CategoryType.real_estate,
                level: CategoryLevel.detail,
                parentId: agriculturalSub.id,
            },
        });
    }

    // =========================================================================
    // 2. Car Categories (سيارات)
    // =========================================================================
    console.log('Seeding Car categories...');

    const carsMain = await prisma.category.upsert({
        where: { parentId_name: { parentId: '', name: 'Cars' } },
        update: {},
        create: {
            name: 'Cars',
            type: CategoryType.car,
            level: CategoryLevel.main,
        },
    });

    // إضافة ماركات شائعة في السوق المحلي لتكون البيانات واقعية
    const carBrands = ['Toyota', 'Hyundai', 'Kia', 'BMW', 'Mercedes-Benz', 'Nissan', 'Suzuki'];
    
    for (const name of carBrands) {
        await prisma.category.upsert({
            where: { parentId_name: { parentId: carsMain.id, name } },
            update: {},
            create: {
                name,
                type: CategoryType.car,
                level: CategoryLevel.sub,
                parentId: carsMain.id,
            },
        });
    }

    // =========================================================================
    // 3. Ownership Statuses (حالات التملك) - حسب الوثيقة
    // =========================================================================
    console.log('Seeding Ownership Statuses...');

    const ownershipStatuses = [
        { name: 'Title Deed', description: 'سند تمليك رسمي' },
        { name: 'Renunciation', description: 'تنازلات' },
        { name: 'Shares', description: 'أسهم' },
        { name: 'Sales Contract', description: 'عقد بيع' },
        { name: 'Cooperative', description: 'جمعيات سكنية' },
    ];

    for (const status of ownershipStatuses) {
        await prisma.ownershipStatus.upsert({
            where: { name: status.name }, // تأكد أن name هو @unique في الـ Schema
            update: {},
            create: {
                name: status.name,
                description: status.description,
            },
        });
    }

    console.log('Database seeding completed successfully!');
}

// تشغيل السكربت مباشرة إذا تم استدعاء الملف
if (require.main === module) {
    seedCategories()
        .catch((e) => {
            console.error('Seeding failed:', e);
            process.exit(1);
        })
        .finally(async () => {
            await prisma.$disconnect();
        });
}