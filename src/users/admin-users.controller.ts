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


@ApiResponse({
    status:401,
    description:"Unauthorized",
    schema:{
      example:{
        error:{
          code:"UNAUTHORIZED",
          message:"Authentication required",
          statusCode:401
        }
      }
    }
  })

  @ApiResponse({
    status:403,
    description:"Forbidden",
    schema:{
      example:{
        error:{
          code:"FORBIDDEN",
          message:"You do not have permission to perform this action",
          statusCode:403
        }
      }
    }
  })

export class AdminUsersController {
    constructor(
        private readonly usersService: UsersService,
    ) {}
    @Get()

    @ApiOperation({
      summary:"Get all users",
      description:"Returns all registered users."
    })
    
    @ApiResponse({
      status:200,
      description:"Users retrieved successfully",
      schema:{
        example:{
          message:"Users retrieved successfully",
          data:{
            users:[
              {
                id:"7d277e8a-7175-44c4-9fb9-e57ceaafc12a",
                firstName:"Ahmad",
                middleName:null,
                lastName:"Ali",
                phone:"0999999999",
                email:"ahmad@example.com",
                role:"user",
                status:"active",
                createdAt:"2026-07-27T08:53:47.816Z",
                updatedAt:"2026-07-27T08:53:47.816Z"
              }
            ]
          }
        }
      }
    })
    getAllUsers(){
        return this.usersService.getAllUsers();
    }
    @Get(":id")

    @ApiOperation({
      summary:"Get user by id",
      description:"Returns a single user by UUID."
    })
    
    @ApiResponse({
      status:200,
      description:"User retrieved successfully",
      schema:{
        example:{
          message:"User retrieved successfully",
          data:{
            user:{
              id:"7d277e8a-7175-44c4-9fb9-e57ceaafc12a",
              firstName:"Ahmad",
              middleName:null,
              lastName:"Ali",
              phone:"0999999999",
              email:"ahmad@example.com",
              role:"user",
              status:"active",
              createdAt:"2026-07-27T08:53:47.816Z",
              updatedAt:"2026-07-27T08:53:47.816Z"
            }
          }
        }
      }
    })
    
    @ApiResponse({
      status:404,
      description:"User not found",
      schema:{
        example:{
          error:{
            code:"USER_NOT_FOUND",
            message:"User does not exist",
            statusCode:404
          }
        }
      }
    })
    getUserById(
        @Param("id", ParseUUIDPipe) id:string,
    ){
        return this.usersService.getUserById(id);
    }
    @Patch(":id/status")

    @ApiOperation({
      summary:"Update user status",
      description:"Activate or suspend a user account."
    })
    
    @ApiResponse({
      status:200,
      description:"User status updated successfully",
      schema:{
        example:{
          message:"User status updated successfully",
          data:{
            user:{
              id:"7d277e8a-7175-44c4-9fb9-e57ceaafc12a",
              status:"suspended"
            }
          }
        }
      }
    })
    
    @ApiResponse({
      status:400,
      description:"Invalid status",
      schema:{
        example:{
          error:{
            code:"VALIDATION_ERROR",
            message:"Invalid user status",
            statusCode:400
          }
        }
      }
    })
    
    @ApiResponse({
      status:404,
      description:"User not found",
      schema:{
        example:{
          error:{
            code:"USER_NOT_FOUND",
            message:"User does not exist",
            statusCode:404
          }
        }
      }
    })
    updateUserStatus(
        @Param("id", ParseUUIDPipe) id:string,
        @Body() dto:UpdateUserStatusDto,
    ){
        return this.usersService.updateUserStatus(id, dto);
    }
}