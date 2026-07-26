import {
    BadRequestException,
    Injectable,
} from '@nestjs/common';


import {
    Prisma,
} from '@prisma/client';


import {
    PrismaService
} from 'src/prisma/prisma.service';



import {
    CreateReviewDto
} from './dto/create-review.dto';





import {
    ReviewValidationHelper
} from './helpers/review-validation.helper';
import { UpdateReviewDto } from './dto/ update-review.dto';



@Injectable()
export class ReviewsService {


constructor(

private readonly prisma: PrismaService,

private readonly validationHelper: ReviewValidationHelper,

){}




async createReview(
    listingId:string,
    userId:string,
    dto:CreateReviewDto,
){


await this.validationHelper.validateListing(
    listingId
);



try{


const review =
await this.prisma.review.create({

data:{

listingId,

userId,

rating:dto.rating,

comment:dto.comment,

},

});



await this.updateListingRating(listingId);



return {

message:"Review created successfully",

data:{
review,
},

};



}catch(error){



if(
error instanceof Prisma.PrismaClientKnownRequestError
&&
error.code === 'P2002'
){

throw new BadRequestException({

code:"REVIEW_ALREADY_EXISTS",

message:"You already reviewed this listing",

});

}



throw error;


}


}






async getListingReviews(
listingId:string,
){


await this.validationHelper.validateListing(
listingId
);



const reviews =
await this.prisma.review.findMany({

where:{
listingId,
},


include:{


user:{

select:{

id:true,

firstName:true,

middleName:true,

lastName:true,

}

}

},


orderBy:{

createdAt:'desc',

},

});


return {
    message:"Reviews retrieved successfully",
    data:{
        reviews
    }
}

}





async updateReview(
id:string,
userId:string,
dto:UpdateReviewDto,
){



const review =
await this.validationHelper.validateReviewOwner(
    id,
    userId,
);



const updatedReview =
await this.prisma.review.update({

where:{
id,
},

data:dto,

});



await this.updateListingRating(
review.listingId
);



return {

message:"Review updated successfully",

data:{
review:updatedReview,
},

};


}







async deleteReview(
id:string,
userId:string,
){


const review =
await this.validationHelper.validateReviewOwner(
id,
userId,
);



await this.prisma.review.delete({

where:{
id,
},

});



await this.updateListingRating(
review.listingId
);



return {

message:"Review deleted successfully",

};


}








private async updateListingRating(
listingId:string,
){



const aggregation =
await this.prisma.review.aggregate({

where:{
listingId,
},


_avg:{
rating:true,
},


_count:{
rating:true,
},


});




await this.prisma.listing.update({

where:{
id:listingId,
},


data:{


rating:

aggregation._avg.rating

?

new Prisma.Decimal(
aggregation._avg.rating.toFixed(1)
)

:

null,



reviewCount:
aggregation._count.rating,


},


});


}



}