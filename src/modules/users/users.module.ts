import { Module } from '@nestjs/common';
import { SecurityModule } from '../../shared/security/security.module';
import { PasswordHasher } from '../../shared/security/password-hasher';
import { UserRepository } from './application/ports/user.repository';
import { GetCurrentUserUseCase } from './application/use-cases/get-current-user/get-current-user.use-case';
import { RegisterUserUseCase } from './application/use-cases/register-user/register-user.use-case';
import { PrismaUserRepository } from './infrastructure/prisma-user.repository';
import { MeController } from './presentation/me.controller';

@Module({
  imports: [SecurityModule],
  controllers: [MeController],
  providers: [
    PrismaUserRepository,
    { provide: UserRepository, useExisting: PrismaUserRepository },
    {
      provide: RegisterUserUseCase,
      inject: [UserRepository, PasswordHasher],
      useFactory: (users: UserRepository, hasher: PasswordHasher) =>
        new RegisterUserUseCase(users, hasher),
    },
    {
      provide: GetCurrentUserUseCase,
      inject: [UserRepository],
      useFactory: (users: UserRepository) => new GetCurrentUserUseCase(users),
    },
  ],
  exports: [UserRepository, RegisterUserUseCase],
})
export class UsersModule {}
