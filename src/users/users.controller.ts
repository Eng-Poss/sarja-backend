import {
    Body,
    Controller,
    Get,
    Patch,
    UseGuards,
  } from "@nestjs/common";
  import { AuthGuard } from "@nestjs/passport";
  import {
    ApiBearerAuth,
    ApiOperation,
    ApiResponse,
    ApiTags,
  } from "@nestjs/swagger";
  
  import { UsersService } from "./users.service";
  import { CurrentUser } from "src/auth/decorators/current-user.decorator";
  import type { JwtPayload } from "src/auth/types/jwt-payload.type";
  import type { AuthenticatedUser } from "src/auth/types/authenticated-user.type";
  import { UpdateProfileDto } from "./dto/update-profile.dto";
  import { ChangePasswordDto } from "./dto/change-password.dto";
  
  @ApiTags("Users")
  @ApiBearerAuth("access-token")
  @Controller("users")
  
  @ApiResponse({
    status: 401,
    description: "Unauthorized",
    schema: {
      example: {
        error: {
          code: "UNAUTHORIZED",
          message: "Authentication required",
          statusCode: 401,
        },
      },
    },
  })
  
  export class UsersController {
    constructor(
      private readonly usersService: UsersService,
    ) {}
  
    // =====================================================
    // GET PROFILE
    // =====================================================
  
    @Get("me")
    @UseGuards(AuthGuard("jwt"))
  
    @ApiOperation({
      summary: "Get current authenticated user profile",
      description:
        "Returns the profile of the currently authenticated user.",
    })
  
    @ApiResponse({
      status: 200,
      description: "Profile retrieved successfully",
      schema: {
        example: {
          message: "Profile retrieved successfully",
          data: {
            user: {
              id: "7d277e8a-7175-44c4-9fb9-e57ceaafc12a",
              firstName: "Ahmad",
              middleName: null,
              lastName: "Ali",
              email: "ahmad@example.com",
              phone: "0999999999",
              role: "user",
              status: "active",
              createdAt: "2026-07-27T08:53:47.816Z",
              updatedAt: "2026-07-27T08:53:47.816Z",
            },
          },
        },
      },
    })
  
    @ApiResponse({
      status: 404,
      description: "User not found",
      schema: {
        example: {
          error: {
            code: "USER_NOT_FOUND",
            message: "User does not exist",
            statusCode: 404,
          },
        },
      },
    })
  
    getProfile(@CurrentUser() user: any) {
      console.log("🔍 محتوى الـ User من الـ Token:", user); // <-- أضف هذا السطر
      
      // جرب user.sub أولاً، وإذا لم تعمل جرب user.id
      const userId = user.sub || user.id; 
      
      return this.usersService.getProfile(userId);
    }
  
    // =====================================================
    // UPDATE PROFILE
    // =====================================================
  
    @Patch("me")
    @UseGuards(AuthGuard("jwt"))
  
    @ApiOperation({
      summary: "Update current user profile",
      description:
        "Updates the authenticated user's profile information.",
    })
  
    @ApiResponse({
      status: 200,
      description: "Profile updated successfully",
      schema: {
        example: {
          message: "Profile updated successfully",
          data: {
            user: {
              id: "7d277e8a-7175-44c4-9fb9-e57ceaafc12a",
              firstName: "Ahmad",
              middleName: null,
              lastName: "Ali",
              phone: "0999999999",
              updatedAt: "2026-07-27T10:00:00.000Z",
            },
          },
        },
      },
    })
  
    @ApiResponse({
      status: 400,
      description: "Invalid profile data",
      schema: {
        example: {
          error: {
            code: "VALIDATION_ERROR",
            message: "Invalid profile data",
            statusCode: 400,
          },
        },
      },
    })
  
    @ApiResponse({
      status: 404,
      description: "User not found",
      schema: {
        example: {
          error: {
            code: "USER_NOT_FOUND",
            message: "User does not exist",
            statusCode: 404,
          },
        },
      },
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
  
    // =====================================================
    // CHANGE PASSWORD
    // =====================================================
  
    @Patch("change-password")
    @UseGuards(AuthGuard("jwt"))
  
    @ApiOperation({
      summary: "Change current user password",
      description:
        "Changes the password of the authenticated user.",
    })
  
    @ApiResponse({
      status: 200,
      description: "Password changed successfully",
      schema: {
        example: {
          message: "Password changed successfully",
          data: null,
        },
      },
    })
  
    @ApiResponse({
      status: 400,
      description: "Current password is incorrect",
      schema: {
        example: {
          error: {
            code: "INVALID_PASSWORD",
            message: "Current password is incorrect",
            statusCode: 400,
          },
        },
      },
    })
  
    @ApiResponse({
      status: 404,
      description: "User not found",
      schema: {
        example: {
          error: {
            code: "USER_NOT_FOUND",
            message: "User does not exist",
            statusCode: 404,
          },
        },
      },
    })
  
    changePassword(
      @CurrentUser() user: JwtPayload,
      @Body() dto: ChangePasswordDto,
    ) {
      return this.usersService.changePassword(
        user.sub,
        dto,
      );
    }
  }