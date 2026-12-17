import { PrismaClient } from '@prisma/client';
const prisma = new PrismaClient();
async function main() {
  const res = await prisma.emailSummary.deleteMany({});
  console.log(`Deleted ${res.count} summaries`);
}
main().catch(console.error).finally(() => prisma.$disconnect());
