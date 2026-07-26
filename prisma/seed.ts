import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "@prisma/client"; 
import { seedAdmin } from "./seed/admin.seed";
import { seedUsers } from "./seed/users.seed";
import { seedCategories } from "./seed/categories.seed";
import { seedOwnershipStatuses } from "./seed/ownership-status.seed";
import { seedOffice } from "./seed/office.seed";
import { seedApprovedListings } from "./seed/approved-listings.seed";
import { seedPendingListings } from "./seed/pending-listings.seed";
import { seedRejectedArchivedListings } from "./seed/rejected-archived-listings.seed";

const prisma = new PrismaClient({
    adapter: new PrismaPg({
    connectionString: process.env.DATABASE_URL!,
    }),
});

async function main(){
    console.log('sedding database')
    await seedAdmin(prisma);
    await seedUsers(prisma);
    
    
    // clean old test data
    await prisma.review.deleteMany();
    await prisma.listingImage.deleteMany();
    await prisma.carPart.deleteMany();
    await prisma.carDetail.deleteMany();
    await prisma.realEstateDetail.deleteMany();
    await prisma.listing.deleteMany();
    await prisma.category.deleteMany();
    
    
    await seedCategories(prisma);
    await seedOwnershipStatuses(prisma);
    await seedOffice(prisma);
    await seedApprovedListings(prisma);
    await seedPendingListings(prisma);
    await seedRejectedArchivedListings(prisma);
}
main()
.finally(async () => {
    await prisma.$disconnect();
});
