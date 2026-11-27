// Owner sign-up and login, handled by Better Auth (a login library).
// Browsers talk to it through /api/auth/... (see src/app/api/auth/[...all]/route.ts).
// It stores users, sessions and password hashes in our own Postgres, using the
// tables at the bottom of prisma/schema.prisma.
import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { prisma } from "@/lib/db";

export const auth = betterAuth({
  // The site's address (the same setting the QR codes use). Better Auth only
  // accepts logins sent from this address, plus the extra ones in trustedOrigins.
  baseURL: process.env.APP_URL,
  trustedOrigins: ["http://localhost:3000"],

  // Signs the login cookies so they can't be faked.
  secret: process.env.BETTER_AUTH_SECRET,

  database: prismaAdapter(prisma, { provider: "postgresql" }),

  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    autoSignIn: true, // log the owner in straight after sign-up
  },

  // Slows down password guessing. Counted per internet address, and stored in
  // the database so every server shares the counts (on Vercel each request
  // can run on a different server).
  rateLimit: {
    enabled: true, // also on in development, so we can see it working
    storage: "database",
    customRules: {
      "/sign-in/email": { window: 60, max: 5 }, // 5 login tries a minute
      "/sign-up/email": { window: 600, max: 5 }, // 5 sign-ups per 10 minutes
    },
  },
});
