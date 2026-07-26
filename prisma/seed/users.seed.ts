import { PrismaClient, UserRole } from "@prisma/client";
import * as bcrypt from "bcrypt";

export async function seedUsers(prisma: PrismaClient) {

    const password = await bcrypt.hash("Password123",10);

    await prisma.user.upsert({
        where:{ phone:"0999999998"},
        update:{},
        create:{
            firstName:"rama",
            middleName:"",
            lastName:"naem",
            phone:"0999999998",
            location:"Suwayda",
            password,
            role:UserRole.user,
        }
    });

    await prisma.user.upsert({
        where:{ phone:"0999999997"},
        update:{},
        create:{
            firstName:"lara",
            middleName:"",
            lastName:"kheer",
            phone:"0999999997",
            location:"Suwayda",
            password,
            role:UserRole.user,
        }
    });

    console.log("Users created");
}