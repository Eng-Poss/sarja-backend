import {
    PrismaClient,
    CategoryLevel,
    CategoryType,
} from "@prisma/client";

export async function seedCategories(
    prisma: PrismaClient,
) {

    await prisma.category.deleteMany();

    const realEstate = await prisma.category.create({
        data: {
            name: "Real Estate",
            type: CategoryType.real_estate,
            level: CategoryLevel.main,
        },
    });

    const car = await prisma.category.create({
        data: {
            name: "Car",
            type: CategoryType.car,
            level: CategoryLevel.main,
        },
    });


    await prisma.category.createMany({
        data: [
            {
                name: "Apartment",
                parentId: realEstate.id,
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
            },
            {
                name: "Villa",
                parentId: realEstate.id,
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
            },
            {
                name: "Shop",
                parentId: realEstate.id,
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
            },
        ],
    });

    console.log("Categories Seeded");
}