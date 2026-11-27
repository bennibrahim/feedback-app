"use client";

// The login form. It sends the details to Better Auth (/api/auth/sign-in/email),
// which checks the password and sets the login cookie. Better Auth also limits
// how many tries one internet address gets per minute.
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type SubmitEvent } from "react";
import {
  buttonClass,
  errorClass,
  inputClass,
  labelClass,
  linkClass,
} from "@/app/form-styles";
import { authClient, authErrorMessage } from "@/lib/auth-client";

export function LoginForm() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorMessage("");
    try {
      const { error } = await authClient.signIn.email({ email, password });
      if (error) {
        setErrorMessage(authErrorMessage(error));
        setSending(false);
        return;
      }
      router.push("/dashboard");
    } catch {
      setErrorMessage("Couldn't reach the server. Check your connection.");
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="email" className={labelClass}>
          Email
        </label>
        <input
          id="email"
          type="email"
          required
          autoComplete="email"
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={inputClass}
        />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>
          Password
        </label>
        <input
          id="password"
          type="password"
          required
          autoComplete="current-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
        />
      </div>

      <button type="submit" disabled={sending} className={buttonClass}>
        {sending ? "Logging in…" : "Log in"}
      </button>
      {errorMessage && (
        <p role="alert" className={errorClass}>
          {errorMessage}
        </p>
      )}

      <p className="text-center text-sm text-stone-600 dark:text-stone-400">
        New here?{" "}
        <Link href="/signup" className={linkClass}>
          Create an account
        </Link>
      </p>
    </form>
  );
}
