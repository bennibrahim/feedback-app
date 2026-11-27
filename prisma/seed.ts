// Seed script: adds one demo business with 3 branches.
// Run it with: npx prisma db seed
// Safe to run more than once: it does nothing if the demo business already exists.
import "dotenv/config";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";

const adapter = new PrismaPg({ connectionString: process.env.DATABASE_URL });
const prisma = new PrismaClient({ adapter });

const BUSINESS_NAME = "Demo Café";
const BRANCH_NAMES = ["Downtown", "Harbour", "Old Town"];

async function main() {
  const existing = await prisma.business.findFirst({
    where: { name: BUSINESS_NAME },
  });
  if (existing) {
    console.log(`"${BUSINESS_NAME}" already exists, nothing to do.`);
    printOwnerLinks(existing.id);
    return;
  }

  // Creates the business and its branches together, in one transaction.
  const business = await prisma.business.create({
    data: {
      name: BUSINESS_NAME,
      branches: { create: BRANCH_NAMES.map((name) => ({ name })) },
    },
    include: { branches: true },
  });

  console.log(`Created "${business.name}" with these branches:`);
  for (const branch of business.branches) {
    console.log(`  ${branch.name}: ${branch.id}`);
  }
  printOwnerLinks(business.id);
}

// There's no owner login in v1, so the owner reaches their pages by link.
function printOwnerLinks(businessId: string) {
  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  console.log(`Owner dashboard:     ${new URL(`/owner/${businessId}`, appUrl)}`);
  console.log(`Owner QR codes page: ${new URL(`/owner/${businessId}/qr`, appUrl)}`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
