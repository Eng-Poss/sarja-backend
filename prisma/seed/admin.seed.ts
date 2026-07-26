import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";

export async function seedAdmin(prisma:PrismaClient){

    const password = await bcrypt.hash(
        'password123',
        10
    );

    const admin = await prisma.user.upsert({
        where:{
            phone:"092222222",
        },
        update:{},
        create:{
            firstName: "Sarja",
            middleName: "Main",
            lastName: "Office",

            phone: "092222222",
            location: "Suwayda",

            email: "oFfice@sarja.com",

            password,

            role: UserRole.admin,
        },

    });

    console.log("Admin created:",admin.phone);
    return admin;
}