import { PrismaClient } from '@prisma/client';
import { seedCategories } from './seed/categories.seed';
import { seedOwnershipStatuses } from './seed/ownership-status.seed';
import { seedUsers } from './seed/users.seed';


const prisma = new PrismaClient();


async function main() {

    console.log('Starting seed...');


    await seedUsers(prisma);

    await seedOwnershipStatuses(prisma);

    await seedCategories(prisma);


    console.log('Seed completed');

}


main()
.catch((error)=>{

    console.error(error);

    process.exit(1);

})
.finally(async()=>{

    await prisma.$disconnect();

    });