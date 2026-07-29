import { Module } from '@nestjs/common';
import { BcryptPasswordHasher } from './bcrypt-password-hasher';
import { PasswordHasher } from './password-hasher';

@Module({
  providers: [BcryptPasswordHasher, { provide: PasswordHasher, useExisting: BcryptPasswordHasher }],
  exports: [PasswordHasher],
})
export class SecurityModule {}
