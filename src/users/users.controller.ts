import { Body, Controller ,Get, Patch, Post, UseGuards } from '@nestjs/common';
import { UsersService } from './users.service'; 
import { CurrentUser } from 'src/auth/decorators/current-user.decorator';
import type { JwtPayload } from 'src/auth/types/jwt-payload.type';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { ChangePasswordDto } from './dto/change-password.dto';
import { AuthGuard } from '@nestjs/passport';
import type { AuthenticatedUser } from 'src/auth/types/authenticated-user.type';
import { ApiTags, ApiBearerAuth, ApiOperation, ApiResponse } from '@nestjs/swagger';

@ApiTags('Users')
@ApiBearerAuth('access-token')
@Controller('users')
export class UsersController {
    constructor(private readonly usersService: UsersService) {}


    @Get('me')
    @UseGuards(AuthGuard('jwt'))
    @ApiOperation({
        summary:'Get current authenticated user profile'
    })
    @ApiResponse({
        status:200,
        description:'Profile retrieved successfully'
    })
    @ApiResponse({
        status:401,
        description:'Unauthorized'
    })
    @ApiResponse({
        status:404,
        description:'User not found'
    })
    getProfile(
        @CurrentUser() user: AuthenticatedUser,
    ) {
        return this.usersService.getProfile(
            user.id,
        );
    }

    @Patch('me')
    @UseGuards(AuthGuard('jwt'))
    @ApiOperation({
        summary:'Update current user profile'
    })
    @ApiResponse({
        status:200,
        description:'Profile updated successfully'
    })
    @ApiResponse({
        status:401,
        description:'Unauthorized'
    })
    updateProfile(
        @CurrentUser() user: JwtPayload,
        @Body() dto: UpdateProfileDto,
    ) {
        return this.usersService.updateProfile(
            user.sub,
            dto,
        );
    }

    @Patch('change-password')
    @UseGuards(AuthGuard('jwt'))
    @ApiOperation({
        summary:'Change current user password'
    })
    @ApiResponse({
        status:200,
        description:'Password changed successfully'
    })
    @ApiResponse({
        status:400,
        description:'Current password incorrect'
    })
    @ApiResponse({
        status:401,
        description:'Unauthorized'
    })
    changePassword(
        @CurrentUser() user: JwtPayload,
        @Body() dto: ChangePasswordDto,
    ){
        return this.usersService.changePassword(
            user.sub,
            dto,
        );
    }
}
