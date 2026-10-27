import {
    PrismaClient,
    Currency,
    ListingStatus,
    ListingType,
    RegistrationType,
    Transmission,
    MechanicalCondition,
    CategoryType,
} from "@prisma/client";


export async function seedPendingListings(
    prisma: PrismaClient,
) {

console.log("Seeding pending listings...");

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



// =============================
// Categories
// =============================

const carCategory = await prisma.category.findFirst({
    where:{
        name:"Car",
        type:CategoryType.car,
    },
});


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


if(
    !carCategory ||
    !realEstateCategory ||
    !apartmentCategory
){
    throw new Error("Categories missing");
}



// =================================
// Pending Car
// =================================


await prisma.listing.create({

data:{


userId:user.id,

officeId:office.id,

categoryId:carCategory.id,


title:"Toyota Corolla 2019",


description:
"Toyota Corolla waiting for office approval",


priceValue:13000,
currency:Currency.Dollar,


listingType:ListingType.buy,


status:ListingStatus.pending,


carDetail:{
create:{

company:"Toyota",

model:"Corolla",

year:2019,

odometer:95000,


registrationType:
RegistrationType.old,


transmission:
Transmission.automatic,


carClass:"Sedan",


mechanicalCondition:
MechanicalCondition.used_parts,


usedPartsDetails:
"Minor engine maintenance required",

}

}


}

});


console.log("Pending car created");




// =================================
// Pending Real Estate
// =================================


await prisma.listing.create({

data:{


userId:user.id,

officeId:office.id,

categoryId:realEstateCategory.id,


title:"Apartment For Rent",


description:
"Apartment available for monthly rent approval",


priceValue:500,
currency:Currency.Dollar,


listingType:ListingType.rental,


status:ListingStatus.pending,



realEstateDetail:{
create:{


subCategoryId:apartmentCategory.id,


areaResidential:100,


floors:2,


rooms:3,


region:"Suwayda",


village:"City Center",


street:"University Road",


}

}


}

});


console.log("Pending apartment created");


console.log("Pending listings seeded");

}