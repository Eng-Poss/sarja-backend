import { PrismaClient } from '@prisma/client';


export async function seedOwnershipStatuses(
    prisma: PrismaClient
) {

    const statuses=[

{
name:'owned',
description:'Property owned by the seller'
},

{
name:'rent',
description:'Property available for rent'
},

{
name:'shared',
description:'Shared ownership'
},

];


for(const status of statuses){

await prisma.ownershipStatus.upsert({

where:{
name:status.name
},

update:{},

create:status

});

}


console.log('Ownership statuses seeded');

}