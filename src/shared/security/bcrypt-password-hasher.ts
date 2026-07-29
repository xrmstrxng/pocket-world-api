import { Injectable } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PasswordHasher } from './password-hasher';

@Injectable()
export class BcryptPasswordHasher extends PasswordHasher {
  hash(plainText: string) {
    return bcrypt.hash(plainText, 12);
  }

  compare(plainText: string, hashedValue: string) {
    return bcrypt.compare(plainText, hashedValue);
  }
}
