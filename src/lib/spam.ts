// Spam protection for the feedback form, in three layers:
//   1. A hidden "honeypot" field that only bots fill in.
//   2. One rating per phone per branch every 12 hours (remembered in a cookie).
//   3. A CAPTCHA (Cloudflare Turnstile), only when traffic looks suspicious.
// Real customers normally never notice any of this.
import { createHmac } from "node:crypto";
import { prisma } from "@/lib/db";

// ---- Layer 1: honeypot -----------------------------------------------------

// The form has a field people can't see. Bots that fill in every field fill
// this one in too; people never do.
export function isHoneypotFilled(value: unknown): boolean {
  return typeof value === "string" && value.trim() !== "";
}

// ---- Layer 2: one rating per phone per branch ------------------------------

export const RATED_COOKIE_HOURS = 12;

// One cookie per branch, so rating Downtown doesn't block rating Harbour.
export function ratedCookieName(branchId: string): string {
  return `rated_${branchId}`;
}

// ---- Layer 3: CAPTCHA when traffic looks suspicious -------------------------

const WINDOW_MINUTES = 10;
// Within the window this many ratings are fine; the next one needs a CAPTCHA.
// Many customers share one address (café Wi-Fi), so we never block outright.
const FREE_RATINGS_PER_ADDRESS = 2; // from one internet address, for one branch
const FREE_RATINGS_PER_BRANCH = 15; // from everyone, for one branch

// The visitor's internet address. On Vercel, the first entry of
// x-forwarded-for is the real visitor (Vercel sets this header itself).
export function getClientIp(request: Request): string {
  const forwarded = request.headers.get("x-forwarded-for");
  return forwarded?.split(",")[0]?.trim() || "unknown";
}

// Scrambles the address with a secret, so we can count ratings from the same
// place without ever storing the real address. Same address in, same hash out.
export function hashIp(ip: string): string {
  const secret = process.env.IP_HASH_SECRET;
  if (!secret) {
    throw new Error(
      "IP_HASH_SECRET is not set. Add it to .env (make one with: openssl rand -hex 32)",
    );
  }
  return createHmac("sha256", secret).update(ip).digest("hex");
}

// True if this rating should prove it comes from a person before we save it.
// Only counts this branch's ratings (a branch belongs to exactly one business).
export async function looksSuspicious(
  branchId: string,
  ipHash: string,
): Promise<boolean> {
  const since = new Date(Date.now() - WINDOW_MINUTES * 60 * 1000);
  const [fromThisAddress, forThisBranch] = await Promise.all([
    prisma.feedback.count({
      where: { branchId, ipHash, createdAt: { gte: since } },
    }),
    prisma.feedback.count({
      where: { branchId, createdAt: { gte: since } },
    }),
  ]);
  return (
    fromThisAddress >= FREE_RATINGS_PER_ADDRESS ||
    forThisBranch >= FREE_RATINGS_PER_BRANCH
  );
}

// Asks Cloudflare whether the CAPTCHA was really solved. We can't take the
// browser's word for it, because a token can be faked.
export async function isCaptchaValid(token: string, ip: string): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret) {
    throw new Error("TURNSTILE_SECRET_KEY is not set in .env");
  }
  const body = new URLSearchParams({ secret, response: token });
  if (ip !== "unknown") body.set("remoteip", ip);

  try {
    const response = await fetch(
      "https://challenges.cloudflare.com/turnstile/v0/siteverify",
      { method: "POST", body },
    );
    const result = (await response.json()) as { success?: boolean };
    return result.success === true;
  } catch (error) {
    // If Cloudflare can't be reached, treat it as "not verified",
    // so spam can't slip through while Cloudflare is down.
    console.error("CAPTCHA check failed:", error);
    return false;
  }
}
