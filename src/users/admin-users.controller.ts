import { Controller, UseGuards, Get, Param, ParseUUIDPipe, Patch, Body } from "@nestjs/common";
import { AuthGuard } from "@nestjs/passport";
import { UserRole } from "@prisma/client";
import { Roles } from "src/auth/decorators/roles.decorator";
import { UpdateUserStatusDto } from "./dto/update-user-status.dto";
import { UsersService } from "./users.service";
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Admin Users')
@ApiBearerAuth('access-token')
@Controller('admin/users')
@UseGuards(AuthGuard('jwt'))
@Roles(UserRole.admin)
export class AdminUsersController {
    constructor(
        private readonly usersService: UsersService,
    ) {}

    @Get()
    @ApiOperation({
        summary:'Get all users'
    })
    @ApiResponse({
        status:200,
        description:'Users retrieved successfully'
    })
    getAllUsers() {
        return this.usersService.getAllUsers();
    }

    @Get(':id')
    @ApiOperation({
        summary:'Get user by id'
    })
    @ApiResponse({
        status:200,
        description:'User retrieved successfully'
    })
    @ApiResponse({
        status:404,
        description:'User not found'
    })
    getUserById(
        @Param('id', ParseUUIDPipe) id: string,
    ) {
        return this.usersService.getUserById(id);
    }

    @Patch(':id/status')
    @ApiOperation({
        summary:'Update user status'
    })
    @ApiResponse({
        status:200,
        description:'User status updated successfully'
    })
    @ApiResponse({
        status:404,
        description:'User not found'
    })
    updateUserStatus(
        @Param('id', ParseUUIDPipe) id: string,
        @Body() dto: UpdateUserStatusDto,
    ) {
        return this.usersService.updateUserStatus(id, dto);
    }
}