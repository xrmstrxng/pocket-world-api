import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import { TokenService } from '../application/ports/token.service';

@Injectable()
export class JwtTokenService extends TokenService {
  constructor(
    private readonly jwt: JwtService,
    private readonly config: ConfigService,
  ) {
    super();
  }

  async sign(input: Parameters<TokenService['sign']>[0]) {
    const duration = this.config.get<string>('JWT_ACCESS_TOKEN_EXPIRES_IN', '1h');
    return {
      accessToken: await this.jwt.signAsync({ sub: input.subject, role: input.role }),
      expiresIn: parseDuration(duration),
    };
  }
}

function parseDuration(value: string) {
  const match = /^(\d+)([smhd])$/.exec(value);
  if (!match) return 3600;
  return Number(match[1]) * { s: 1, m: 60, h: 3600, d: 86400 }[match[2]]!;
}
