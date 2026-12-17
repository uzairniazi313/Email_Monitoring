import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  await prisma.email.updateMany({ data: { isImportant: false } });
  await prisma.emailSummary.deleteMany({});
  console.log('Reset all importance and deleted summaries.');
}
main().catch(console.error).finally(() => prisma.$disconnect());
