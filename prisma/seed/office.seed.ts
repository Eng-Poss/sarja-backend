import { PrismaClient } from "@prisma/client";


export async function seedOffice(
    prisma: PrismaClient,
) {


const admin = await prisma.user.findUnique({

    where:{
        phone:"092222222"
    },

});


if(!admin){
    throw new Error("Admin not found");
}



await prisma.office.upsert({

    where:{
        userId: admin.id,
    },


    update:{
        officeName:"Sarja Office",
        licenseNumber:"LIC-0001",
        address:"Suwayda",
        phone:"092222222",
    },


    create:{
        userId:admin.id,
        officeName:"Sarja Office",
        licenseNumber:"LIC-0001",
        address:"Suwayda",
        phone:"092222222",
    },


});


console.log("Office seeded");

}