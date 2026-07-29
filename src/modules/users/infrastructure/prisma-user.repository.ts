import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../shared/infrastructure/database/prisma.service';
import { UserEmailAlreadyExistsError } from '../../../shared/domain/errors';
import { UserRepository } from '../application/ports/user.repository';
import type { User } from '../domain/user';
import { UserPrismaMapper } from './user-prisma.mapper';

@Injectable()
export class PrismaUserRepository extends UserRepository {
  constructor(private readonly prisma: PrismaService) {
    super();
  }

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    return user ? UserPrismaMapper.toDomain(user) : null;
  }

  async findByEmail(email: string) {
    const user = await this.prisma.user.findUnique({ where: { email } });
    return user ? UserPrismaMapper.toDomain(user) : null;
  }

  async create(user: User) {
    try {
      const created = await this.prisma.user.create({
        data: {
          id: user.id,
          name: user.name,
          email: user.email.value,
          birthDate: user.birthDate,
          passwordHash: user.passwordHash,
          role: user.role,
          createdAt: user.createdAt,
          updatedAt: user.updatedAt,
        },
      });
      return UserPrismaMapper.toDomain(created);
    } catch (error) {
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new UserEmailAlreadyExistsError();
      }
      throw error;
    }
  }
}
