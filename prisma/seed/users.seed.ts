import { PrismaClient, UserRole, UserStatus } from '@prisma/client';
import * as bcrypt from 'bcrypt';

export async function seedUsers(
    prisma: PrismaClient
) {


const password = await bcrypt.hash(
    'Admin12345',
    10
);


await prisma.user.upsert({

where:{
    email:'admin@sarja.com'
},

update:{},

create:{

    firstName:'Admin',

    middleName:'',

    lastName:'Sarja',

    phone:'0999999999',

    location:'Suwayda',

    email:'admin@sarja.com',

    password,

    role:UserRole.admin,

    status:UserStatus.active,

}

});



await prisma.user.upsert({

where:{
    email:'user1@sarja.com'
},

update:{},

create:{

    firstName:'Ahmad',

    middleName:'Ali',

    lastName:'Hassan',

    phone:'0999999998',

    location:'Suwayda',

    email:'user1@sarja.com',

    password,

    role:UserRole.user,

    status:UserStatus.active,

}

});



await prisma.user.upsert({

where:{
    email:'user2@sarja.com'
},

update:{},

create:{

    firstName:'Omar',

    middleName:'Mohamed',

    lastName:'Saleh',

    phone:'0999999997',

    location:'Shahba',

    email:'user2@sarja.com',

    password,

    role:UserRole.user,

    status:UserStatus.active,

}

});


console.log('Users seeded');

}