"use client";

// The feedback form: 1–5 stars, an optional comment, and a submit button.
// It runs in the browser so taps respond instantly. The API still checks
// everything on the server; the checks here are only for convenience.
import { useState, type ReactNode, type SubmitEvent } from "react";
import { Turnstile } from "@marsidev/react-turnstile";
import { MAX_COMMENT_LENGTH } from "@/lib/validation";

const RATING_LABELS = ["Poor", "Fair", "Good", "Very good", "Excellent"];

// "needsCaptcha": the server thinks traffic looks suspicious and wants a CAPTCHA.
// "alreadyRated": this phone already rated this branch in the last 12 hours.
type Status =
  | "idle"
  | "sending"
  | "sent"
  | "error"
  | "needsCaptcha"
  | "alreadyRated";

type FeedbackFormProps = {
  branchId: string;
  branchName: string;
  businessName: string;
  captchaSiteKey: string; // public key for Cloudflare's CAPTCHA widget
};

export function FeedbackForm({
  branchId,
  branchName,
  businessName,
  captchaSiteKey,
}: FeedbackFormProps) {
  const [rating, setRating] = useState(0); // 0 means no star picked yet
  const [comment, setComment] = useState("");
  const [website, setWebsite] = useState(""); // the hidden honeypot field
  const [status, setStatus] = useState<Status>("idle");
  const [errorMessage, setErrorMessage] = useState("");
  // Each CAPTCHA answer works only once, so bumping this shows a fresh one.
  const [captchaAttempt, setCaptchaAttempt] = useState(0);

  async function handleSubmit(event: SubmitEvent<HTMLFormElement>) {
    event.preventDefault(); // stop the browser from reloading the page
    await send();
  }

  // Sends the feedback. Called again, with a token, once a CAPTCHA is solved.
  async function send(captchaToken?: string) {
    setStatus("sending");
    setErrorMessage("");

    try {
      const response = await fetch("/api/feedback", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          branchId,
          rating,
          comment,
          website,
          captchaToken,
        }),
      });
      if (response.ok) {
        setStatus("sent");
        return;
      }
      // The server explains what was wrong, e.g. "Rating must be ...".
      const data = await response.json().catch(() => null);
      if (data?.alreadyRated) {
        setStatus("alreadyRated");
        return;
      }
      setErrorMessage(data?.error ?? "Something went wrong. Please try again.");
      if (data?.captchaRequired) {
        setCaptchaAttempt((attempt) => attempt + 1);
        setStatus("needsCaptcha");
        return;
      }
      setStatus("error");
    } catch {
      // The request never reached the server, e.g. no signal.
      setErrorMessage(
        "Couldn't send your feedback. Check your connection and try again.",
      );
      setStatus("error");
    }
  }

  if (status === "sent") {
    return (
      <DoneMessage title="Thank you!">
        Your feedback helps {businessName} {branchName} get better.
      </DoneMessage>
    );
  }

  if (status === "alreadyRated") {
    return (
      <DoneMessage title="Thanks, we already have your rating">
        You rated {businessName} {branchName} recently. You can rate it again
        12 hours after your last rating.
      </DoneMessage>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Honeypot: hidden from people (off-screen, skipped by Tab and by
          screen readers). Bots that fill in every field fill this in too. */}
      <div
        aria-hidden="true"
        className="absolute -left-[9999px] size-px overflow-hidden"
      >
        <label htmlFor="website">Website</label>
        <input
          id="website"
          type="text"
          tabIndex={-1}
          autoComplete="off"
          value={website}
          onChange={(event) => setWebsite(event.target.value)}
        />
      </div>

      <div className="text-center">
        <p className="text-sm font-medium text-amber-700 dark:text-amber-400">
          {businessName} · {branchName}
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-stone-900 dark:text-stone-50">
          How was your visit?
        </h1>
      </div>

      <fieldset>
        <legend className="sr-only">Your rating</legend>
        <div className="flex justify-center gap-0.5">
          {[1, 2, 3, 4, 5].map((star) => (
            <button
              key={star}
              type="button"
              onClick={() => setRating(star)}
              aria-label={star === 1 ? "1 star" : `${star} stars`}
              aria-pressed={rating === star}
              className="rounded-full p-1 transition active:scale-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600"
            >
              <StarIcon filled={star <= rating} />
            </button>
          ))}
        </div>
        {/* Says the rating in words, and is read out by screen readers. */}
        <p
          aria-live="polite"
          className="mt-2 h-5 text-center text-sm text-stone-600 dark:text-stone-400"
        >
          {rating > 0 ? RATING_LABELS[rating - 1] : "Tap a star to rate"}
        </p>
      </fieldset>

      <div>
        <label
          htmlFor="comment"
          className="block text-sm font-medium text-stone-700 dark:text-stone-300"
        >
          Anything else?{" "}
          <span className="font-normal text-stone-500">(optional)</span>
        </label>
        <textarea
          id="comment"
          value={comment}
          onChange={(event) => setComment(event.target.value)}
          maxLength={MAX_COMMENT_LENGTH}
          rows={3}
          placeholder="What did you like? What could be better?"
          className="mt-2 block w-full resize-none rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 placeholder:text-stone-400 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/30 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100 dark:placeholder:text-stone-500"
        />
        <p className="mt-1 text-right text-xs text-stone-500">
          {comment.length}/{MAX_COMMENT_LENGTH}
        </p>
      </div>

      <button
        type="submit"
        disabled={
          rating === 0 || status === "sending" || status === "needsCaptcha"
        }
        className="w-full rounded-xl bg-amber-700 px-4 py-3 text-base font-semibold text-white transition hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 dark:disabled:bg-stone-800"
      >
        {status === "sending"
          ? "Sending…"
          : status === "needsCaptcha"
            ? "Complete the check below"
            : "Send feedback"}
      </button>

      {status === "needsCaptcha" && (
        <div className="space-y-3 text-center">
          <p role="alert" className="text-sm text-stone-600 dark:text-stone-400">
            {errorMessage}
          </p>
          {/* Cloudflare's CAPTCHA. It often ticks itself; once it's solved,
              we send the feedback again automatically with its answer. */}
          <div className="flex justify-center">
            <Turnstile
              key={captchaAttempt}
              siteKey={captchaSiteKey}
              onSuccess={(token) => send(token)}
            />
          </div>
        </div>
      )}

      {status === "error" && (
        <p
          role="alert"
          className="text-center text-sm text-red-700 dark:text-red-400"
        >
          {errorMessage}
        </p>
      )}
    </form>
  );
}

// The final screen: a tick, a title and a short message.
function DoneMessage({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <div role="status" className="py-6 text-center">
      <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-amber-100 dark:bg-amber-500/15">
        <svg
          viewBox="0 0 24 24"
          aria-hidden="true"
          className="size-7 fill-none stroke-amber-700 dark:stroke-amber-400"
          strokeWidth={2.5}
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
      </div>
      <h1 className="mt-4 text-2xl font-semibold text-stone-900 dark:text-stone-50">
        {title}
      </h1>
      <p className="mt-2 text-stone-600 dark:text-stone-400">{children}</p>
    </div>
  );
}

function StarIcon({ filled }: { filled: boolean }) {
  return (
    <svg
      viewBox="0 0 24 24"
      aria-hidden="true"
      strokeWidth={1.5}
      strokeLinejoin="round"
      className={`size-10 transition-colors ${
        filled
          ? "fill-amber-400 stroke-amber-500"
          : "fill-transparent stroke-stone-300 dark:stroke-stone-600"
      }`}
    >
      <path d="M12 2.5l2.94 5.96 6.56.95-4.75 4.63 1.12 6.54L12 17.5l-5.87 3.08 1.12-6.54L2.5 9.41l6.56-.95L12 2.5z" />
    </svg>
  );
}
