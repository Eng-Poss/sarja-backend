import { NotFoundException, BadRequestException, Injectable } from "@nestjs/common";
import { ListingStatus } from "@prisma/client";
import { ErrorCode } from "src/common/errors/error-codes.enum";
import { PrismaService } from "src/prisma/prisma.service";
import { ListingValidationHelper } from "./listing-validation.helper";


@Injectable()
export class ListingStatusHelper{
constructor(
    private readonly prisma : PrismaService,
    private readonly validationHelper: ListingValidationHelper,
){}


    
        async submitListing(id:string,userId:string){
            const listing = await this.prisma.listing.findUnique({
                where:{
                    id
                }
            });
            if(!listing){
                throw new NotFoundException({
                    code:ErrorCode.LISTING_NOT_FOUND,
                    message:"Listing not found"
                });
            }
            if(listing.userId !== userId){
                throw new BadRequestException({
                    code: ErrorCode.INSUFFICIENT_PERMISSIONS,
                    message: "You are not allowed to submit this listing",
                });
            }
    
            this.validationHelper.validateListingStatus(
                listing.status,
                ListingStatus.rejected,
            );
            const updateListing = await this.prisma.listing.update({
                where:{
                    id,
                },
                data:{
                    status:ListingStatus.pending
                }
            });
            return {
                message: "Listing submitted successfully",
                data:{
                    listing:updateListing
                }
            }
        }
    
        async approveListing(id:string){
            const listing = await this.prisma.listing.findUnique({
                where:{
                    id,
                }
            });
            if(!listing){
                throw new NotFoundException({
                    code:ErrorCode.LISTING_NOT_FOUND,
                    message:"Listing not found"
                    });
            }
            this.validationHelper.validateListingStatus(
                listing.status,
                ListingStatus.pending
            );
            const updateListing = await this.prisma.listing.update({
                where:{
                    id,
                },
                data:{
                    status :ListingStatus.approved,
                
                }
            });
            return{
                message: "Listing approved successfully",
                data:{
                    listing:updateListing
                }
            }
        }
    
    
    
    
        async rejectListing(id:string){
            const listing = await this.prisma.listing.findUnique({
                where:{
                    id,
                }
            });
            if(!listing){
                throw new NotFoundException({
                    code:ErrorCode.LISTING_NOT_FOUND,
                    message:"Listing not found"
                    });
            }
            this.validationHelper.validateListingStatus(
                listing.status,
                ListingStatus.pending
            );
            const updateListing = await this.prisma.listing.update({
                where:{
                    id,
                },
                data:{
                    status :ListingStatus.rejected
                }
            });
            return{
                message: "Listing rejected successfully",
                data:{
                    listing:updateListing,
                }
            }
        }
    
    
        async archiveListing(id:string){
            const listing = await this.prisma.listing.findUnique({
                where:{
                    id,
                }
            });
            if(!listing){
                throw new NotFoundException({
                    code:ErrorCode.LISTING_NOT_FOUND,
                    message:"Listing not found"
                    });
            }
            this.validationHelper.validateListingStatus(
                listing.status,
                ListingStatus.approved
            );
            const updateListing = await this.prisma.listing.update({
                where:{
                    id,
                },
                data:{
                    status :ListingStatus.archived
                }
            });
            return{
                message: "Listing archive successfully",
                data:{
                    listing:updateListing,
                }
            }
        }
        async featureListing(id: string) {

            const listing = await this.prisma.listing.findUnique({
                where: { id },
            });
        
            if (!listing) {
                throw new NotFoundException({
                    code: ErrorCode.LISTING_NOT_FOUND,
                    message: 'Listing not found',
                });
            }
        
            const updatedListing = await this.prisma.listing.update({
                where: { id },
                data: {
                    isFeatured: !listing.isFeatured,
                },
            });
        
            return {
                message: 'Listing feature status updated successfully',
                data: {
                    listing: updatedListing,
                },
            };
        }

        async reserveListing(id: string) {

            const listing = await this.prisma.listing.findUnique({
                where: { id },
            });
        
            if (!listing) {
                throw new NotFoundException({
                    code: ErrorCode.LISTING_NOT_FOUND,
                    message: 'Listing not found',
                });
            }
        
            const updatedListing = await this.prisma.listing.update({
                where: { id },
                data: {
                    isReserved: !listing.isReserved,
                },
            });
        
            return {
                message: 'Listing reservation status updated successfully',
                data: {
                    listing: updatedListing,
                },
            };
        }

        async restoreListing(id: string) {
            const listing = await this.prisma.listing.findUnique({
                where: { id },
            });
    
            if (!listing) {
                throw new NotFoundException({
                    code: ErrorCode.LISTING_NOT_FOUND,
                    message: "Listing not found",
                });
            }
    
            if (listing.status !== ListingStatus.archived) {
                throw new BadRequestException({
                    code: "INVALID_LISTING_STATUS",
                    message: "Only archived listings can be restored",
                });
            }
    
            const updatedListing = await this.prisma.listing.update({
                where: { id },
                data: {
                    status: ListingStatus.approved,
                },
            });
    
            return {
                message: "Listing restored successfully",
                data: {
                    listing: updatedListing,
                },
            };
        }
    
}