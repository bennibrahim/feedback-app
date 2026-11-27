// Lets browser code (the sign-up, login and logout buttons) call Better Auth.
// It sends requests to /api/auth/... on this same site.
import { createAuthClient } from "better-auth/react";

export const authClient = createAuthClient();

// Turns a Better Auth error into a short message for a form.
export function authErrorMessage(error: {
  status?: number;
  message?: string;
}): string {
  if (error.status === 429) {
    return "Too many attempts. Please wait a minute and try again.";
  }
  return error.message || "Something went wrong. Please try again.";
}
