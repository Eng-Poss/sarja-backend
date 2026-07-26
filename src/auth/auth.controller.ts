import { Body ,Controller, Post } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/Register.dto';   
import { LoginDto } from './dto/Login.dto';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';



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
    @ApiResponse({
        status:201,
        description:'User registered successfully'
    })
    @ApiResponse({
        status:409,
        description:'Email or phone already exists'
    })
    register(@Body() dto: RegisterDto){
        return this.authService.register(dto);
    }

    @Post('login')
    @ApiOperation({
        summary:'Login user and receive JWT token'
    })
    @ApiResponse({
        status:200,
        description:'Login successful'
    })
    @ApiResponse({
        status:401,
        description:'Invalid credentials'
    })
    login(@Body() dto: LoginDto){
        return this.authService.login(dto);
    }   
    
}

