import { Body ,Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/Register.dto';   
import { LoginDto } from './dto/Login.dto';
import { ApiOperation, ApiResponse, ApiTags,ApiBody } from '@nestjs/swagger';



@ApiTags('Auth')
@Controller('auth')
export class AuthController {
    constructor(
        private readonly authService: AuthService,
    ){}

    @Post('register')
    @ApiOperation({
        summary:'Create new user account'
    })
    @ApiBody({
        schema:{
            example:{
                firstName:"Saeed",
                middleName:"Ahmad",
                lastName:"Ali",
                phone:"0999123456",
                location:"Swaida",
                email:"saeed@example.com",
                password:"Password123"
            }
        }
    })
    @ApiResponse({
        status:201,
        description:'User registered successfully',
        schema:{
            example:{
                message:"User registered successfully",
                data:{
                    user:{
                        id:"7b2f5e9a-xxxx",
                        firstName:"Saeed",
                        lastName:"Ali",
                        phone:"0999123456",
                        email:"saeed@example.com",
                        role:"user"
                    },
                    accessToken:"jwt_token_here"
                }
            }
        }
    })
    @ApiResponse({
        status:409,
        description:'Email or phone already exists',
        schema:{
            example:{
                error:{
                    code:"USER_ALREADY_EXISTS",
                    message:"Email or phone already exists",
                    statusCode:409
                }
            }
        }
    })
    register(@Body() dto: RegisterDto){
        return this.authService.register(dto);
    }

    @Post('login')
    @ApiOperation({
        summary:'Login user and receive JWT token'
    })
    @ApiBody({
        schema:{
            example:{
                phone:"0999123456",
                password:"Password123"
            }
        }
    })
    @ApiResponse({
        status:200,
        description:'Login successful',
        schema:{
            example:{
                message:"Login successful",
                data:{
                    user:{
                        id:"7b2f5e9a-xxxx",
                        firstName:"Saeed",
                        lastName:"Ali",
                        role:"user"
                    },
                    accessToken:"jwt_token_here"
                }
            }
        }
    })
    @ApiResponse({
        status:401,
        description:'Invalid credentials',
        schema:{
            example:{
                error:{
                    code:"INVALID_CREDENTIALS",
                    message:"Invalid phone or password",
                    statusCode:401
                }
            }
        }
    })
    login(@Body() dto: LoginDto){
        return this.authService.login(dto);
    }   
    
}

