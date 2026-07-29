import { PrismaClient, UserRole } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = (process.env.SEED_ADMIN_EMAIL ?? 'admin@pocketworld.com').trim().toLowerCase();
  const name = process.env.SEED_ADMIN_NAME ?? 'Pocket World Admin';
  const passwordHash = await bcrypt.hash(process.env.SEED_ADMIN_PASSWORD ?? 'ChangeMe123!', 12);

  await prisma.user.upsert({
    where: { email },
    update: { name, passwordHash, role: UserRole.ADMIN },
    create: {
      name,
      email,
      birthDate: new Date('1990-01-01T00:00:00.000Z'),
      passwordHash,
      role: UserRole.ADMIN,
    },
  });
}

void main().finally(() => prisma.$disconnect());
