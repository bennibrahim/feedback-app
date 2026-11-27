// Seed script: adds one demo business with 3 branches, and a demo owner login.
// Run it with: npx prisma db seed
// Safe to run more than once: anything that already exists is left alone.
import "dotenv/config"; // first, so the settings below are loaded from .env
import { auth } from "../src/lib/auth";
import { prisma } from "../src/lib/db";

const BUSINESS_NAME = "Demo Café";
const BRANCH_NAMES = ["Downtown", "Harbour", "Old Town"];
const DEMO_OWNER_EMAIL = "demo@example.com";

async function main() {
  const business = await ensureDemoBusiness();
  await ensureDemoOwner(business.id);

  const appUrl = process.env.APP_URL ?? "http://localhost:3000";
  console.log(`Owner login: ${new URL("/login", appUrl)}`);
  console.log(
    `  Demo owner: ${DEMO_OWNER_EMAIL} (password: DEMO_OWNER_PASSWORD in .env)`,
  );
}

// Demo Café and its branches.
async function ensureDemoBusiness() {
  const existing = await prisma.business.findFirst({
    where: { name: BUSINESS_NAME },
  });
  if (existing) {
    console.log(`"${BUSINESS_NAME}" already exists.`);
    return existing;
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
  return business;
}

// A login for Demo Café's owner. It's created through Better Auth's own
// sign-up function, so the password is hashed exactly like a real sign-up.
async function ensureDemoOwner(businessId: string) {
  const password = process.env.DEMO_OWNER_PASSWORD;
  if (!password) {
    console.log("DEMO_OWNER_PASSWORD isn't set in .env, so no demo owner.");
    return;
  }

  let user = await prisma.user.findUnique({
    where: { email: DEMO_OWNER_EMAIL },
  });
  if (user) {
    console.log(`Demo owner ${DEMO_OWNER_EMAIL} already exists.`);
  } else {
    const result = await auth.api.signUpEmail({
      body: { name: "Demo Café owner", email: DEMO_OWNER_EMAIL, password },
    });
    user = await prisma.user.findUniqueOrThrow({ where: { id: result.user.id } });
    console.log(`Created demo owner ${DEMO_OWNER_EMAIL}.`);
  }

  // Give Demo Café to the demo owner, unless it already has an owner.
  await prisma.business.updateMany({
    where: { id: businessId, ownerId: null },
    data: { ownerId: user.id },
  });
}

main()
  .catch((error) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
