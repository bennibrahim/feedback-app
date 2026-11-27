// Better Auth's own endpoints, e.g. /api/auth/sign-up/email,
// /api/auth/sign-in/email and /api/auth/sign-out. The login and sign-up
// forms call these. "[...all]" means this one file answers every /api/auth/... URL.
import { toNextJsHandler } from "better-auth/next-js";
import { auth } from "@/lib/auth";

export const { GET, POST } = toNextJsHandler(auth);
