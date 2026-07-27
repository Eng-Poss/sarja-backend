import {
    PrismaClient,
    CategoryType,
    CategoryLevel,
} from '@prisma/client';


export async function seedCategories(
    prisma: PrismaClient,
) {

    let realEstate = await prisma.category.findFirst({
        where: {
            name: 'Real Estate',
            parentId: null,
        },
    });


    if (!realEstate) {
        realEstate = await prisma.category.create({
            data: {
                name: 'Real Estate',
                type: CategoryType.real_estate,
                level: CategoryLevel.main,
            },
        });
    }



    let residential = await prisma.category.findFirst({
        where: {
            name: 'Residential',
            parentId: realEstate.id,
        },
    });


    if (!residential) {
        residential = await prisma.category.create({
            data: {
                name: 'Residential',
                type: CategoryType.real_estate,
                level: CategoryLevel.sub,
                parentId: realEstate.id,
            },
        });
    }



    const residentialDetails = [
        'House',
        'Villa',
        'Apartment',
    ];


    for (const name of residentialDetails) {

        const exists = await prisma.category.findFirst({
            where:{
                name,
                parentId: residential.id,
            },
        });


        if(!exists){
            await prisma.category.create({
                data:{
                    name,
                    type:CategoryType.real_estate,
                    level:CategoryLevel.detail,
                    parentId:residential.id,
                },
            });
        }
    }




    let cars = await prisma.category.findFirst({
        where:{
            name:'Cars',
            parentId:null,
        },
    });


    if(!cars){
        cars = await prisma.category.create({
            data:{
                name:'Cars',
                type:CategoryType.car,
                level:CategoryLevel.main,
            },
        });
    }




    const carBrands = [
        'Toyota',
        'BMW',
    ];


    for(const name of carBrands){

        const exists = await prisma.category.findFirst({
            where:{
                name,
                parentId:cars.id,
            },
        });


        if(!exists){
            await prisma.category.create({
                data:{
                    name,
                    type:CategoryType.car,
                    level:CategoryLevel.sub,
                    parentId:cars.id,
                },
            });
        }
    }



    console.log('Categories seeded successfully');

}