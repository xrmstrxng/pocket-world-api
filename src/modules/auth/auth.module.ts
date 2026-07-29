import { Global, Module } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtModule, type JwtSignOptions } from '@nestjs/jwt';
import { PassportModule } from '@nestjs/passport';
import { PasswordHasher } from '../../shared/security/password-hasher';
import { SecurityModule } from '../../shared/security/security.module';
import { UserRepository } from '../users/application/ports/user.repository';
import { UsersModule } from '../users/users.module';
import { TokenService } from './application/ports/token.service';
import { AuthenticateUserUseCase } from './application/use-cases/authenticate-user/authenticate-user.use-case';
import { JwtTokenService } from './infrastructure/jwt-token.service';
import { JwtStrategy } from './infrastructure/jwt.strategy';
import { AuthController } from './presentation/auth.controller';
import { JwtAuthGuard, RolesGuard } from './presentation/auth.guards';

@Global()
@Module({
  imports: [
    UsersModule,
    SecurityModule,
    PassportModule,
    JwtModule.registerAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => ({
        secret: config.get('JWT_ACCESS_TOKEN_SECRET', 'development-secret-change-me-32chars'),
        signOptions: {
          expiresIn: config.get<JwtSignOptions['expiresIn']>('JWT_ACCESS_TOKEN_EXPIRES_IN', '1h'),
        },
      }),
    }),
  ],
  controllers: [AuthController],
  providers: [
    JwtTokenService,
    JwtStrategy,
    JwtAuthGuard,
    RolesGuard,
    { provide: TokenService, useExisting: JwtTokenService },
    {
      provide: AuthenticateUserUseCase,
      inject: [UserRepository, PasswordHasher, TokenService],
      useFactory: (users: UserRepository, hasher: PasswordHasher, tokens: TokenService) =>
        new AuthenticateUserUseCase(users, hasher, tokens),
    },
  ],
  exports: [JwtAuthGuard, RolesGuard],
})
export class AuthModule {}
