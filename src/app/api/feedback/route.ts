// POST /api/feedback
// Saves one customer's rating (and optional comment) for one branch,
// after the spam checks in src/lib/spam.ts.
import { cookies } from "next/headers";
import { prisma } from "@/lib/db";
import {
  getClientIp,
  hashIp,
  isCaptchaValid,
  isHoneypotFilled,
  looksSuspicious,
  RATED_COOKIE_HOURS,
  ratedCookieName,
} from "@/lib/spam";
import { validateFeedback } from "@/lib/validation";

export async function POST(request: Request) {
  // 1. Read the body. Anything that isn't JSON is rejected.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  // 2. Spam layer 1: a filled-in honeypot means a bot. Pretend it worked,
  //    so the bot doesn't learn it was caught, but save nothing.
  if (
    typeof body === "object" &&
    body !== null &&
    isHoneypotFilled((body as Record<string, unknown>).website)
  ) {
    return Response.json({ ok: true }, { status: 201 });
  }

  // 3. Check the input on the server. Never trust what the browser sends.
  const result = validateFeedback(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  const { branchId, rating, comment, captchaToken } = result.data;

  // 4. Spam layer 2: this phone already rated this branch recently.
  const cookieStore = await cookies();
  if (cookieStore.has(ratedCookieName(branchId))) {
    return Response.json(
      {
        error: "You've already rated this branch today. Thank you!",
        alreadyRated: true,
      },
      { status: 429 },
    );
  }

  try {
    // 5. The branch must exist. A branch belongs to exactly one business,
    //    so this request can only ever touch that one business's data.
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { id: true },
    });
    if (!branch) {
      return Response.json({ error: "Branch not found." }, { status: 404 });
    }

    // 6. Spam layer 3: if traffic looks suspicious, a solved CAPTCHA is needed.
    const ip = getClientIp(request);
    const ipHash = hashIp(ip);
    if (await looksSuspicious(branch.id, ipHash)) {
      if (!captchaToken) {
        return Response.json(
          { error: "Please confirm you're a person.", captchaRequired: true },
          { status: 429 },
        );
      }
      if (!(await isCaptchaValid(captchaToken, ip))) {
        return Response.json(
          {
            error: "That check didn't work. Please try again.",
            captchaRequired: true,
          },
          { status: 403 },
        );
      }
    }

    // 7. Save the feedback, then remember (in a cookie) that this phone
    //    rated this branch, for the next 12 hours.
    await prisma.feedback.create({
      data: { branchId: branch.id, rating, comment, ipHash },
    });
    cookieStore.set(ratedCookieName(branch.id), "1", {
      maxAge: RATED_COOKIE_HOURS * 60 * 60,
      httpOnly: true, // page scripts can't read or change it
      secure: process.env.NODE_ENV === "production", // HTTPS only when live
      sameSite: "lax",
      path: "/api/feedback", // only sent to this API, nowhere else
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    // Log the details for us, but never show database errors to the visitor.
    console.error("Failed to save feedback:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
