import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { UserStatus } from '@prisma/client';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { PrismaService } from 'src/prisma/prisma.service';
import { JwtPayload } from '../types/jwt-payload.type';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(
    configService: ConfigService,
    private readonly prisma: PrismaService,
  ) {
    const secret = configService.get<string>('JWT_SECRET');
    if (!secret) {
      throw new Error('JWT_SECRET is not configured');
    }
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: secret,
    });
  }

  async validate(payload: JwtPayload) {
    const user = await this.prisma.user.findUnique({
      where: {
        id: payload.sub,
      },
      select: {
        id: true,
        phone: true,
        role: true,
        status: true,
        tokenVersion: true,
        isVerified: true,
      },
    });

    if (!user) {
      throw new UnauthorizedException('Invalid token');
    }

    if (user.tokenVersion !== payload.tokenVersion) {
      throw new UnauthorizedException('Token has been revoked (Logged out)');
    }

    if (!user.isVerified) {
      throw new UnauthorizedException(
        'Account not verified. Please verify your phone number first.',
      );
    }

    if (user.status === UserStatus.suspended) {
      throw new UnauthorizedException('User account is suspended');
    }

    return {
      sub: user.id,
      phone: user.phone,
      role: user.role,
      status: user.status,
    };
  }
}
