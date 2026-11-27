// Owner page: a printable QR code for each branch of one business.
// URL: /owner/<business id>/qr
// There's no owner login in v1, so this link itself is the key to the page.
import { Suspense } from "react";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { prisma } from "@/lib/db";
import { getFeedbackUrl, makeQrCodePng } from "@/lib/qr";
import { isValidUuid } from "@/lib/validation";

export default function QrCodesPage({
  params,
}: PageProps<"/owner/[businessId]/qr">) {
  return (
    <main className="flex-1 bg-stone-100 px-4 py-10 font-sans dark:bg-stone-950 print:bg-white print:p-0">
      <div className="mx-auto max-w-5xl">
        <Suspense fallback={<LoadingPlaceholder />}>
          <QrCodeList params={params} />
        </Suspense>
      </div>
    </main>
  );
}

// Loads the business and its branches, then makes a QR code for each branch.
// It reads the URL and the database, so it has to sit inside <Suspense>.
async function QrCodeList({
  params,
}: {
  params: Promise<{ businessId: string }>;
}) {
  const { businessId } = await params;
  if (!isValidUuid(businessId)) notFound();

  // Database work happens per visit, never while Next.js prerenders the page.
  // (Logging in to Postgres uses random numbers, which prerendering forbids.)
  await connection();

  // One query, filtered by business: this business and only its own branches.
  const business = await prisma.business.findUnique({
    where: { id: businessId },
    select: {
      name: true,
      branches: { select: { id: true, name: true }, orderBy: { name: "asc" } },
    },
  });
  if (!business) notFound();

  // Each branch's link, plus a QR code picture of that link.
  const branches = await Promise.all(
    business.branches.map(async (branch) => {
      const url = getFeedbackUrl(branch.id);
      const qrCode = await makeQrCodePng(url);
      return { ...branch, url, qrCode };
    }),
  );

  return (
    <>
      <header className="mb-8 text-center print:mb-6">
        <Link
          href={`/owner/${businessId}`}
          className="mb-4 inline-block text-sm font-medium text-amber-700 hover:underline dark:text-amber-400 print:hidden"
        >
          ← Dashboard
        </Link>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50 print:text-black">
          {business.name}: QR codes
        </h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400 print:hidden">
          Print these and put them on your tables. Each code opens the feedback
          page for that branch.
        </p>
      </header>

      {branches.length === 0 ? (
        <p className="text-center text-stone-600 dark:text-stone-400">
          No branches yet.
        </p>
      ) : (
        // The cards stay white even in dark mode: scanners need dark squares
        // on a light background. When printed, a dashed border shows where to cut.
        <ul className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3 print:grid-cols-3 print:gap-4">
          {branches.map((branch) => (
            <li
              key={branch.id}
              className="rounded-3xl bg-white p-6 text-center shadow-sm ring-1 ring-stone-200 dark:ring-stone-800 print:break-inside-avoid print:border print:border-dashed print:border-stone-400 print:shadow-none print:ring-0"
            >
              <h2 className="text-lg font-semibold text-stone-900">
                {branch.name}
              </h2>
              <Image
                src={branch.qrCode}
                alt={`QR code for ${branch.name}`}
                width={240}
                height={240}
                // Load every code right away, so printing always includes them.
                loading="eager"
                className="mx-auto mt-4"
              />
              <p className="mt-3 text-xs break-all text-stone-500">
                {branch.url}
              </p>
              <a
                href={branch.qrCode}
                download={`${toFileName(business.name)}-${toFileName(branch.name)}-qr.png`}
                className="mt-4 inline-block rounded-xl bg-amber-700 px-4 py-2 text-sm font-semibold text-white transition hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 print:hidden"
              >
                Download PNG
              </a>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}

// Turns a name into a safe file name part: "Demo Café" → "demo-cafe".
function toFileName(text: string): string {
  return text
    .normalize("NFD") // splits "é" into "e" plus a separate accent mark
    .replace(/[^a-zA-Z0-9]+/g, "-") // spaces, accents and symbols become "-"
    .replace(/^-+|-+$/g, "") // no "-" at the start or end
    .toLowerCase();
}

// Grey boxes in the same shape as the page, so nothing jumps when it loads.
function LoadingPlaceholder() {
  return (
    <div role="status" className="animate-pulse">
      <span className="sr-only">Loading…</span>
      <div className="mx-auto mb-8 h-8 w-64 max-w-full rounded bg-stone-200 dark:bg-stone-800" />
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3].map((n) => (
          <div
            key={n}
            className="h-104 rounded-3xl bg-stone-200 dark:bg-stone-800"
          />
        ))}
      </div>
    </div>
  );
}
