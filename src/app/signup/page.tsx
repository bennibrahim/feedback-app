// Owner sign-up, step 1 of 2: create an account.
// Step 2 (the café name and branches) appears on the dashboard right after.
import type { Metadata } from "next";
import { cardClass, pageClass } from "@/app/form-styles";
import { SignupForm } from "./signup-form";

export const metadata: Metadata = { title: "Sign up · Café Feedback" };

export default function SignupPage() {
  return (
    <main className={pageClass}>
      <div className={cardClass}>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">
          Create your owner account
        </h1>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
          Step 1 of 2. Next you&apos;ll add your café and its branches.
        </p>
        <SignupForm />
      </div>
    </main>
  );
}
