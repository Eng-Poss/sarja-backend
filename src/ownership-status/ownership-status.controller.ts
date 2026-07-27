    import { Controller, Get } from '@nestjs/common';
    import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
    import { OwnershipStatusService } from './ownership-status.service';

    @ApiTags('Ownership Status')
    @Controller('ownership-statuses')
    export class OwnershipStatusController {
    constructor(
        private readonly ownershipService: OwnershipStatusService,
    ) {}

    @Get()
    @ApiOperation({
        summary: 'Get all ownership statuses',
        description:
        'Returns all ownership statuses used when creating real estate listings.',
    })
    @ApiResponse({
        status:200,
        description:"Ownership statuses retrieved successfully",
        schema:{
          example:{
            message:"Ownership statuses retrieved successfully",
            data:{
              statuses:[
                {
                  id:"fdfac0e4-6472-4774-ab7f-7ff85511ea8a",
                  name:"owned",
                  description:"Property owned by the seller",
                  createdAt:"2026-07-27T08:53:49.212Z",
                  updatedAt:"2026-07-27T08:53:49.212Z"
                },
                {
                  id:"72aade98-944f-4645-b3f2-7903d7506ac9",
                  name:"rent",
                  description:"Property available for rent",
                  createdAt:"2026-07-27T08:53:49.312Z",
                  updatedAt:"2026-07-27T08:53:49.312Z"
                }
              ]
            }
          }
        }
      })
    getAll() {
        return this.ownershipService.findAll();
    }
    }