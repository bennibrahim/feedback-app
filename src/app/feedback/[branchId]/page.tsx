// The page a customer sees after scanning a branch's QR code.
// URL: /feedback/<branch id>
import { Suspense } from "react";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { isValidUuid } from "@/lib/validation";
import { FeedbackForm } from "./feedback-form";

export default function FeedbackPage({
  params,
}: PageProps<"/feedback/[branchId]">) {
  return (
    <main className="flex flex-1 items-center justify-center bg-stone-100 p-4 font-sans dark:bg-stone-950">
      <div className="w-full max-w-md rounded-3xl bg-white p-5 shadow-sm ring-1 ring-stone-200 sm:p-8 dark:bg-stone-900 dark:ring-stone-800">
        {/* The placeholder shows instantly while the branch loads. */}
        <Suspense fallback={<LoadingPlaceholder />}>
          <BranchFeedback params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// Reads the branch id from the URL, loads the branch, then shows the form.
// This can only happen when someone visits, so Next.js requires it to sit
// inside <Suspense> (because Cache Components is turned on).
async function BranchFeedback({
  params,
}: {
  params: Promise<{ branchId: string }>;
}) {
  const { branchId } = await params;
  if (!isValidUuid(branchId)) notFound();

  // Database work happens per visit, never while Next.js prerenders the page.
  // (Logging in to Postgres uses random numbers, which prerendering forbids.)
  await connection();

  const branch = await prisma.branch.findUnique({
    where: { id: branchId },
    select: { id: true, name: true, business: { select: { name: true } } },
  });
  if (!branch) notFound();

  return (
    <FeedbackForm
      branchId={branch.id}
      branchName={branch.name}
      businessName={branch.business.name}
      // Public key for the CAPTCHA widget (safe to send to the browser).
      captchaSiteKey={process.env.TURNSTILE_SITE_KEY ?? ""}
    />
  );
}

// Grey boxes in the same shape as the form, so nothing jumps when it loads.
function LoadingPlaceholder() {
  return (
    <div role="status" className="animate-pulse space-y-6">
      <span className="sr-only">Loading…</span>
      <div className="mx-auto h-4 w-32 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mx-auto h-8 w-56 rounded bg-stone-200 dark:bg-stone-800" />
      <div className="mx-auto h-12 w-64 max-w-full rounded bg-stone-200 dark:bg-stone-800" />
      <div className="h-28 rounded-xl bg-stone-200 dark:bg-stone-800" />
      <div className="h-12 rounded-xl bg-stone-200 dark:bg-stone-800" />
    </div>
  );
}
