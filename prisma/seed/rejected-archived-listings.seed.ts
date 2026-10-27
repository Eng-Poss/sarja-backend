import {
    PrismaClient,
    Currency,
    ListingStatus,
    ListingType,
    CategoryType,
} from "@prisma/client";


export async function seedRejectedArchivedListings(
    prisma: PrismaClient,
) {

console.log("Seeding rejected and archived listings...");


const user = await prisma.user.findUnique({
    where:{
        phone:"0999999998",
    },
});


if(!user){
    throw new Error("User not found");
}


const office = await prisma.office.findFirst();

if(!office){
    throw new Error("Office not found");
}



const realEstateCategory = await prisma.category.findFirst({
    where:{
        name:"Real Estate",
        type:CategoryType.real_estate,
    },
});


const apartmentCategory = await prisma.category.findFirst({
    where:{
        name:"Apartment",
    },
});


if(!realEstateCategory || !apartmentCategory){
    throw new Error("Categories missing");
}



// =====================================
// Rejected Listing
// =====================================


await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:realEstateCategory.id,


title:"Apartment With Missing Documents",

description:
"Apartment submitted without ownership documents",


priceValue:45000,
currency:Currency.Dollar,


listingType:ListingType.buy,


status:ListingStatus.rejected,


notes:
"Rejected because ownership documents are missing",



realEstateDetail:{
create:{

subCategoryId:apartmentCategory.id,

areaResidential:110,

floors:2,

rooms:3,

region:"Suwayda",

village:"Old City",

street:"Main Road",

}

}


}

});


console.log("Rejected listing created");




// =====================================
// Archived Listing
// =====================================


await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:realEstateCategory.id,


title:"Old Apartment Archived",


description:
"Old listing removed from active listings",


priceValue:30000,
currency:Currency.Dollar,


listingType:ListingType.buy,


status:ListingStatus.archived,


notes:
"Owner requested archive",



realEstateDetail:{
create:{

subCategoryId:apartmentCategory.id,

areaResidential:90,

floors:1,

rooms:2,

region:"Suwayda",

village:"Village Area",

street:"Old Street",

}

}


}

});


console.log("Archived listing created");


console.log("Rejected and archived listings seeded");

}