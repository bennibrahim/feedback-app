// Owner login.
import type { Metadata } from "next";
import { cardClass, pageClass } from "@/app/form-styles";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in · Café Feedback" };

export default function LoginPage() {
  return (
    <main className={pageClass}>
      <div className={cardClass}>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">
          Owner login
        </h1>
        <p className="mt-1 text-sm text-stone-600 dark:text-stone-400">
          See your café&apos;s ratings and QR codes.
        </p>
        <LoginForm />
      </div>
    </main>
  );
}
