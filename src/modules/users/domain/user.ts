import { InvalidUserError } from '../../../shared/domain/errors';
import { Email } from '../../../shared/domain/email';

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
}

export class User {
  private constructor(
    readonly id: string,
    readonly name: string,
    readonly email: Email,
    readonly birthDate: Date,
    readonly passwordHash: string,
    readonly role: UserRole,
    readonly createdAt: Date,
    readonly updatedAt: Date,
  ) {}

  static create(input: {
    id: string;
    name: string;
    email: Email;
    birthDate: Date;
    passwordHash: string;
    role?: UserRole;
    createdAt?: Date;
    updatedAt?: Date;
  }) {
    const name = input.name.trim();
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    if (
      name.length < 2 ||
      name.length > 120 ||
      Number.isNaN(input.birthDate.getTime()) ||
      input.birthDate >= today
    ) {
      throw new InvalidUserError();
    }
    const now = new Date();
    return new User(
      input.id,
      name,
      input.email,
      input.birthDate,
      input.passwordHash,
      input.role ?? UserRole.USER,
      input.createdAt ?? now,
      input.updatedAt ?? now,
    );
  }
}
