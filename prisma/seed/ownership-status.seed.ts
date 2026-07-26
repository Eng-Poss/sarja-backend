    import { PrismaClient } from "@prisma/client";

    export async function seedOwnershipStatuses(
    prisma: PrismaClient,
    ) {
    console.log("Seeding Ownership Statuses...");

    await prisma.ownershipStatus.deleteMany();

    await prisma.ownershipStatus.createMany({
        data: [
        {
            name: "أخضر",
            description: "ملكية خضراء",
        },
        {
            name: "زراعي",
            description: "ملكية زراعية",
        },
        {
            name: "تجاري",
            description: "ملكية تجارية",
        },
        {
            name: "مشترك",
            description: "ملكية مشتركة",
        },
        ],
    });

    console.log("Ownership Statuses Seeded");
    }