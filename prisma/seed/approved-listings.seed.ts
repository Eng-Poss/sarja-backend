import {
    PrismaClient,
    Currency,
    ListingStatus,
    ListingType,
    RegistrationType,
    Transmission,
    MechanicalCondition,
    PartCondition,
    CategoryType,
} from "@prisma/client";


export async function seedApprovedListings(
    prisma: PrismaClient,
) {

console.log("Seeding approved listings...");

const office = await prisma.office.findFirst();

if (!office) {
    throw new Error("Office not found");
}


const user = await prisma.user.findUnique({
    where:{
        phone:"0999999998",
    },
});


if(!user){
    throw new Error("User not found");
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


const villaCategory = await prisma.category.findFirst({
    where:{
        name:"Villa",
    },
});


const shopCategory = await prisma.category.findFirst({
    where:{
        name:"Shop",
    },
});



if(
    !carCategory ||
    !realEstateCategory ||
    !apartmentCategory ||
    !villaCategory ||
    !shopCategory
){
    throw new Error("Categories missing");
}



// =================================
// 1 - Hyundai Elantra
// =================================

await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:carCategory.id,


title:"Hyundai Elantra 2020",

description:
"Excellent condition Hyundai Elantra with full maintenance history",


priceValue:14500,
currency:Currency.Dollar,


listingType:ListingType.buy,

status:ListingStatus.approved,


isFeatured:true,

rating:4.8,

reviewCount:2,


carDetail:{
create:{

company:"Hyundai",

model:"Elantra",

year:2020,

odometer:85000,


registrationType:RegistrationType.old,

transmission:Transmission.automatic,


carClass:"Sedan",


mechanicalCondition:
MechanicalCondition.clean,


parts:{
create:[

{
partName:"Battery",
condition:PartCondition.replaced,
},

{
partName:"Brake Pads",
condition:PartCondition.original,
}

]

}


}

}

}

});

console.log("Hyundai created");



// =================================
// 2 - Kia Sportage
// =================================


await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:carCategory.id,


title:"Kia Sportage 2022",

description:
"Modern SUV in very good condition",


priceValue:22000,
currency:Currency.Dollar,


listingType:ListingType.buy,

status:ListingStatus.approved,


isFeatured:false,


carDetail:{
create:{

company:"Kia",

model:"Sportage",

year:2022,


odometer:40000,


registrationType:RegistrationType.new,


transmission:Transmission.automatic,


carClass:"SUV",


mechanicalCondition:
MechanicalCondition.clean,


}

}

}

});


console.log("Kia created");




// =================================
// 3 - Apartment
// =================================


await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:realEstateCategory.id,


title:"Modern Apartment in Suwayda",

description:
"Apartment near city center with good finishing",


priceValue:65000,
currency:Currency.Dollar,


listingType:ListingType.buy,


status:ListingStatus.approved,


realEstateDetail:{
create:{


subCategoryId:apartmentCategory.id,


areaResidential:120,


floors:3,


rooms:4,


region:"Suwayda",

village:"City Center",

street:"Main Street",


}

}


}

});


console.log("Apartment created");




// =================================
// 4 - Villa
// =================================


await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:realEstateCategory.id,


title:"Luxury Villa",

description:
"Large villa with garden and private parking",


priceValue:180000,
currency:Currency.Dollar,


listingType:ListingType.buy,


status:ListingStatus.approved,


realEstateDetail:{
create:{


subCategoryId:villaCategory.id,


areaLand:500,


areaResidential:250,


floors:2,


rooms:7,


region:"Suwayda",


village:"Countryside",


street:"Villa Area",


}

}


}

});


console.log("Villa created");




// =================================
// 5 - Shop
// =================================


await prisma.listing.create({

data:{

userId:user.id,

officeId:office.id,

categoryId:realEstateCategory.id,


title:"Commercial Shop",

description:
"Shop suitable for commercial activities",


priceValue:90000,
currency:Currency.Dollar,


listingType:ListingType.buy,


status:ListingStatus.approved,


realEstateDetail:{
create:{


subCategoryId:shopCategory.id,


areaResidential:80,


floors:1,


rooms:2,


region:"Suwayda",


street:"Market Street",


}

}


}

});


console.log("Shop created");


console.log("Approved listings seeded");

}