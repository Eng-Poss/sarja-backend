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
        status: 200,
        description: 'Ownership statuses retrieved successfully',
    })
    getAll() {
        return this.ownershipService.findAll();
    }
    }