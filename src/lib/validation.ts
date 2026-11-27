// Input rules for feedback, in one place.
// The API uses these as the real check. The page reuses a couple of them,
// but the browser is never trusted: the server always checks again.

export const MAX_COMMENT_LENGTH = 500;

const UUID_PATTERN =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

// True if the value looks like a UUID (the format of our ids).
// We check this before querying, because Postgres throws an error
// if you ask it for a UUID column with something that isn't one.
export function isValidUuid(value: unknown): value is string {
  return typeof value === "string" && UUID_PATTERN.test(value);
}

// Cloudflare's CAPTCHA tokens are at most this long.
const MAX_CAPTCHA_TOKEN_LENGTH = 2048;

export type FeedbackInput = {
  branchId: string;
  rating: number;
  comment: string | null;
  captchaToken: string | null; // only sent after the visitor solved a CAPTCHA
};

type ValidationResult =
  | { ok: true; data: FeedbackInput }
  | { ok: false; error: string };

// Checks the body of a POST /api/feedback request.
// Returns clean data if everything is valid, or a message saying what's wrong.
export function validateFeedback(body: unknown): ValidationResult {
  if (typeof body !== "object" || body === null) {
    return { ok: false, error: "Request body must be a JSON object." };
  }
  const { branchId, rating, comment, captchaToken } = body as Record<
    string,
    unknown
  >;

  if (!isValidUuid(branchId)) {
    return { ok: false, error: "Branch ID is missing or not valid." };
  }

  // Must be an actual number, a whole one, from 1 to 5.
  // So "5" (text), 2.5 and 6 are all rejected.
  if (
    typeof rating !== "number" ||
    !Number.isInteger(rating) ||
    rating < 1 ||
    rating > 5
  ) {
    return { ok: false, error: "Rating must be a whole number from 1 to 5." };
  }

  // The comment is optional, but if it's there it must be text.
  if (comment !== undefined && comment !== null && typeof comment !== "string") {
    return { ok: false, error: "Comment must be text." };
  }
  const trimmedComment = typeof comment === "string" ? comment.trim() : "";
  if (trimmedComment.length > MAX_COMMENT_LENGTH) {
    return {
      ok: false,
      error: `Comment must be ${MAX_COMMENT_LENGTH} characters or fewer.`,
    };
  }

  // The CAPTCHA token is optional, but if it's there it must be sensible text.
  if (
    captchaToken !== undefined &&
    captchaToken !== null &&
    (typeof captchaToken !== "string" ||
      captchaToken.length > MAX_CAPTCHA_TOKEN_LENGTH)
  ) {
    return { ok: false, error: "CAPTCHA token is not valid." };
  }

  return {
    ok: true,
    data: {
      branchId,
      rating,
      // An empty or spaces-only comment is saved as "no comment".
      comment: trimmedComment === "" ? null : trimmedComment,
      captchaToken:
        typeof captchaToken === "string" && captchaToken !== ""
          ? captchaToken
          : null,
    },
  };
}

// ---- "Set up your café" form (after an owner signs up) ----------------------

export const MAX_BRANCHES = 10;
const MAX_BUSINESS_NAME_LENGTH = 100;
const MAX_BRANCH_NAME_LENGTH = 60;

type BusinessSetupResult =
  | { ok: true; data: { businessName: string; branchNames: string[] } }
  | { ok: false; error: string };

// Checks the café name and the branch names (typed one per line).
export function validateBusinessSetup(
  businessName: unknown,
  branchNamesText: unknown,
): BusinessSetupResult {
  if (typeof businessName !== "string" || typeof branchNamesText !== "string") {
    return { ok: false, error: "Please fill in both fields." };
  }

  const name = businessName.trim();
  if (name === "" || name.length > MAX_BUSINESS_NAME_LENGTH) {
    return {
      ok: false,
      error: `Café name must be 1–${MAX_BUSINESS_NAME_LENGTH} characters.`,
    };
  }

  // One branch per line; blank lines and extra spaces are ignored.
  const branchNames = branchNamesText
    .split("\n")
    .map((line) => line.trim())
    .filter((line) => line !== "");
  if (branchNames.length === 0 || branchNames.length > MAX_BRANCHES) {
    return {
      ok: false,
      error: `Add between 1 and ${MAX_BRANCHES} branches, one per line.`,
    };
  }
  if (branchNames.some((branch) => branch.length > MAX_BRANCH_NAME_LENGTH)) {
    return {
      ok: false,
      error: `Each branch name must be ${MAX_BRANCH_NAME_LENGTH} characters or fewer.`,
    };
  }
  // "Downtown" and "downtown" count as the same branch.
  const lowerCaseNames = new Set(branchNames.map((b) => b.toLowerCase()));
  if (lowerCaseNames.size !== branchNames.length) {
    return { ok: false, error: "Each branch needs a different name." };
  }

  return { ok: true, data: { businessName: name, branchNames } };
}
