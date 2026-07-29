import type { User as PrismaUser } from '@prisma/client';
import { Email } from '../../../shared/domain/email';
import { User, UserRole } from '../domain/user';

export class UserPrismaMapper {
  static toDomain(user: PrismaUser) {
    return User.create({
      id: user.id,
      name: user.name,
      email: Email.create(user.email),
      birthDate: user.birthDate,
      passwordHash: user.passwordHash,
      role: user.role as UserRole,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    });
  }
}
