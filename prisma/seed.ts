import { PrismaClient } from '@prisma/client';
import { PrismaPg } from '@prisma/adapter-pg';
import { seedCategories } from './seed/categories.seed';
import { seedOwnershipStatuses } from './seed/ownership-status.seed';
import { seedUsers } from './seed/users.seed';
import { seedCars } from './seed/cars.seed';
import { seedLocations } from './seed/locations.seed';


    const adapter = new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
    });


    const prisma = new PrismaClient({
    adapter,
    });

    async function main() {
    await seedUsers(prisma);
    await seedCategories(prisma);

    await seedOwnershipStatuses(prisma);
    await seedCars(prisma);

    await seedLocations(prisma);

    console.log('Database seeded successfully');

    }


    main()
    .catch((error) => {
    console.error(error);
    process.exit(1); })
    .finally(async () => {await prisma.$disconnect();
    });