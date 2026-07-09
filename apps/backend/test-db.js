import { PrismaClient } from '@prisma/client';

const prisma = new PrismaClient();

async function main() {
  try {
    await prisma.$connect();
    console.log('Connected OK');
    const r = await prisma.$queryRawUnsafe('SELECT 1 as test');
    console.log('Query OK:', r);
  } catch (e) {
    console.error('Connection Error:', e.message, '\nCode:', e.code);
  } finally {
    await prisma.$disconnect();
  }
}

main();
