// Owner dashboard: for each branch, the average rating, the number of
// responses, and the latest comments.
// URL: /owner/<business id>
// There's no owner login in v1, so this link itself is the key to the page.
import { Suspense } from "react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { getBranchFeedback, type BranchFeedback } from "@/lib/feedback-stats";
import { isValidUuid } from "@/lib/validation";

export default function DashboardPage({
  params,
}: PageProps<"/owner/[businessId]">) {
  return (
    <main className="flex-1 bg-stone-100 px-4 py-10 font-sans dark:bg-stone-950">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<LoadingPlaceholder />}>
          <Dashboard params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// Loads the business, its branches and their feedback numbers.
// It reads the URL and the database, so it has to sit inside <Suspense>.
async function Dashboard({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  if (!isValidUuid(businessId)) notFound();

  // Database work (and reading the clock) happens per visit, never while
  // Next.js prerenders the page. (Logging in to Postgres uses random numbers,
  // which prerendering forbids.)
  await connection();

  // This business and only its own branches.
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: {
      name: true,
      branches: { select: { id: true }, orderBy: { name: "asc" } },
    },
  });
  if (!business) notFound();

  // The same function the API uses, for every branch at the same time.
  const results = await Promise.all(
    business.branches.map((branch) => getBranchFeedback(businessId, branch.id)),
  );
  const branches = results.filter((result) => result !== null);

  // "3 hours ago" needs the current time, loaded like any other data.
  const now = getRequestTime();

  return (
    <>
      <header className="mb-8 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">
          {business.name} dashboard
        </h1>
        <Link
          href={`/owner/${businessId}/qr`}
          className="text-sm font-medium text-amber-700 hover:underline dark:text-amber-400"
        >
          QR codes →
        </Link>
      </header>

      {branches.length === 0 ? (
        <p className="text-stone-600 dark:text-stone-400">No branches yet.</p>
      ) : (
        // items-start: each card keeps its own height instead of stretching
        // to match the tallest one.
        <ul className="grid items-start gap-6 lg:grid-cols-3">
          {branches.map((data) => (
            <BranchCard key={data.branch.id} data={data} now={now} />
          ))}
        </ul>
      )}
    </>
  );
}

function BranchCard({ data, now }: { data: BranchFeedback; now: number }) {
  const { branch, averageRating, responseCount, latestComments } = data;

  return (
    <li className="rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 dark:bg-stone-900 dark:ring-stone-800">
      <h2 className="text-lg font-semibold text-stone-900 dark:text-stone-50">
        {branch.name}
      </h2>

      {averageRating === null ? (
        <p className="mt-4 text-stone-500">No feedback yet.</p>
      ) : (
        <>
          <div className="mt-4 flex items-center gap-3">
            <p className="text-4xl font-semibold text-stone-900 dark:text-stone-50">
              {averageRating.toFixed(1)}
            </p>
            <div>
              {/* The number already says the rating, so screen readers skip the stars. */}
              <span aria-hidden="true">
                <Stars rating={Math.round(averageRating)} />
              </span>
              <p className="text-sm text-stone-500">
                out of 5 · {responseCount}{" "}
                {responseCount === 1 ? "response" : "responses"}
              </p>
            </div>
          </div>

          <h3 className="mt-6 text-sm font-medium text-stone-500">
            Latest comments
          </h3>
          {latestComments.length === 0 ? (
            <p className="mt-2 text-sm text-stone-500">No comments yet.</p>
          ) : (
            <ul className="mt-2 space-y-3">
              {latestComments.map((feedback) => (
                <li
                  key={feedback.id}
                  className="rounded-xl bg-stone-50 p-3 dark:bg-stone-950"
                >
                  <div className="flex items-center justify-between gap-2 text-xs text-stone-500">
                    <Stars rating={feedback.rating} />
                    <span>{timeAgo(feedback.createdAt, now)}</span>
                  </div>
                  {/* React escapes this text, so a comment can't inject HTML. */}
                  <p className="mt-1 text-sm break-words whitespace-pre-line text-stone-800 dark:text-stone-200">
                    {feedback.comment}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </>
      )}
    </li>
  );
}

// A rating as five stars, e.g. ★★★★★ with the first 4 filled for a 4.
function Stars({ rating }: { rating: number }) {
  return (
    <span
      role="img"
      aria-label={`${rating} out of 5 stars`}
      className="tracking-wider"
    >
      <span className="text-amber-500">{"★".repeat(rating)}</span>
      <span className="text-stone-300 dark:text-stone-600">
        {"★".repeat(5 - rating)}
      </span>
    </span>
  );
}

// The current time for this visit (connection() above makes sure it's read
// when someone visits, not at build time). It's a separate function because
// React components should only turn data into HTML; reading the clock is
// loading data, like reading the database.
function getRequestTime(): number {
  return Date.now();
}

// "just now", "5 minutes ago", "yesterday", "3 weeks ago".
// Relative times don't depend on the server's time zone (Vercel runs on UTC).
const relativeTime = new Intl.RelativeTimeFormat("en", { numeric: "auto" });
const UNITS: [Intl.RelativeTimeFormatUnit, number][] = [
  ["year", 365 * 24 * 60 * 60],
  ["month", 30 * 24 * 60 * 60],
  ["week", 7 * 24 * 60 * 60],
  ["day", 24 * 60 * 60],
  ["hour", 60 * 60],
  ["minute", 60],
];

function timeAgo(date: Date, now: number): string {
  const seconds = (date.getTime() - now) / 1000; // negative = in the past
  for (const [unit, unitSeconds] of UNITS) {
    if (Math.abs(seconds) >= unitSeconds) {
      return relativeTime.format(Math.trunc(seconds / unitSeconds), unit);
    }
  }
  return "just now";
}

// Grey boxes in the same shape as the page, so nothing jumps when it loads.
function LoadingPlaceholder() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Loading…</span>
      <div className="mb-8 h-8 w-64 max-w-full rounded bg-stone-200 dark:bg-stone-800" />
      <div className="grid gap-6 lg:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-80 rounded-3xl bg-stone-200 dark:bg-stone-800"
          />
        ))}
      </div>
    </div>
  );
}
