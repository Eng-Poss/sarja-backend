import { Injectable, UnauthorizedException } from "@nestjs/common";
import { ConfigService } from "@nestjs/config";
import { PassportStrategy } from "@nestjs/passport";
import { UserStatus } from "@prisma/client";
import { ExtractJwt, Strategy } from "passport-jwt";
import { PrismaService } from "src/prisma/prisma.service";
import { JwtPayload } from "../types/jwt-payload.type";

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
    constructor(
        configService: ConfigService,
        private readonly prisma: PrismaService
        
    ){
        super({
                jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
                ignoreExpiration: false,
                secretOrKey: configService.get<string>('JWT_SECRET')!,
        })
    }


    async validate(payload: JwtPayload) {
        const user = await this.prisma.user.findUnique({ 
            where: {
                    id: payload.sub 
                } });
                
                if (!user) {
                throw new UnauthorizedException('Invalid token');
            }   
                if(user.status === UserStatus.suspended){
                    throw new UnauthorizedException('User account is suspended');
                }
                            
                return {
                    sub: user.id,
                    phone: user.phone,
                    role: user.role,
                };
                
    }
}
