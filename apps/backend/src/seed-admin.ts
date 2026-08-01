/**
 * Creates the default admin account.
 * Run with: npx ts-node -r tsconfig-paths/register src/seed-admin.ts
 * from apps/backend
 */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

async function main() {
  const email = 'admin@interviewplatform.com';
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    console.log('Admin already exists:', existing.email);
    return;
  }

  const password = await bcrypt.hash('admin123', 10);
  const admin = await prisma.user.create({
    data: { email, name: 'Platform Admin', password, role: 'ADMIN' },
  });
  console.log('✅  Admin created:', admin.email, '/ password: admin123');
}

main().catch(console.error).finally(() => prisma.$disconnect());
