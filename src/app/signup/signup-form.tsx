"use client";

// The sign-up form. It sends the details to Better Auth (/api/auth/sign-up/email),
// which checks them again on the server, hashes the password, saves the
// account and logs the owner in.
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

export function SignupForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [sending, setSending] = useState(false);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault();
    setSending(true);
    setErrorMessage("");
    try {
      const { error } = await authClient.signUp.email({ name, email, password });
      if (error) {
        setErrorMessage(authErrorMessage(error));
        setSending(false);
        return;
      }
      // Logged in now. The dashboard asks for the café's details next.
      router.push("/dashboard");
    } catch {
      setErrorMessage("Couldn't reach the server. Check your connection.");
      setSending(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="mt-6 space-y-4">
      <div>
        <label htmlFor="name" className={labelClass}>
          Your name
        </label>
        <input
          id="name"
          required
          autoComplete="name"
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={inputClass}
        />
      </div>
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
          Password <span className="font-normal text-stone-500">(8+ characters)</span>
        </label>
        <input
          id="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={inputClass}
        />
      </div>

      <button type="submit" disabled={sending} className={buttonClass}>
        {sending ? "Creating account…" : "Create account"}
      </button>
      {errorMessage && (
        <p role="alert" className={errorClass}>
          {errorMessage}
        </p>
      )}

      <p className="text-center text-sm text-stone-600 dark:text-stone-400">
        Already have an account?{" "}
        <Link href="/login" className={linkClass}>
          Log in
        </Link>
      </p>
    </form>
  );
}
