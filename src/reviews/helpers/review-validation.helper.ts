import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';

import {
    ListingStatus,
} from '@prisma/client';

import {
    PrismaService
} from 'src/prisma/prisma.service';


import {
    ErrorCode
} from 'src/common/errors/error-codes.enum';



@Injectable()
export class ReviewValidationHelper {


constructor(
    private readonly prisma: PrismaService,
){}



async validateListing(listingId:string){


    const listing =
    await this.prisma.listing.findUnique({
        where:{
            id: listingId,
        },
    });



    if(!listing){

        throw new NotFoundException({

            code: ErrorCode.LISTING_NOT_FOUND,

            message:"Listing not found",

        });

    }



    if(listing.status !== ListingStatus.approved){

        throw new BadRequestException({

            code: ErrorCode.INVALID_LISTING_STATUS,

            message:"Only approved listings can receive reviews",

        });

    }



    return listing;

}





async validateReviewOwner(
    reviewId:string,
    userId:string,
){


    const review =
    await this.prisma.review.findUnique({

        where:{
            id:reviewId,
        },

    });



    if(!review){

        throw new NotFoundException({

            code:ErrorCode.REVIEW_NOT_FOUND,

            message:"Review not found",

        });

    }




    if(review.userId !== userId){

        throw new BadRequestException({

            code:ErrorCode.INSUFFICIENT_PERMISSIONS,

            message:"You are not allowed to modify this review",

        });

    }



    return review;

}



}