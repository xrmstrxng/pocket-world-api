import { Injectable, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PassportStrategy } from '@nestjs/passport';
import { ExtractJwt, Strategy } from 'passport-jwt';
import { UserRole } from '../../users/domain/user';
import type { AuthenticatedUser } from '../presentation/auth.guards';

@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy) {
  constructor(config: ConfigService) {
    super({
      jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
      ignoreExpiration: false,
      secretOrKey: config.getOrThrow<string>('JWT_ACCESS_TOKEN_SECRET'),
    });
  }

  validate(payload: { sub?: string; role?: UserRole }): AuthenticatedUser {
    if (!payload.sub || !payload.role || !Object.values(UserRole).includes(payload.role)) {
      throw new UnauthorizedException();
    }
    return { id: payload.sub, role: payload.role };
  }
}
