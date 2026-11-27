// The home page, for café owners: links to sign up or log in.
// (Customers never come here: their QR codes open /feedback/<branch> directly.)
import Link from "next/link";
import { buttonClass, cardClass, linkClass, pageClass } from "@/app/form-styles";

export default function Home() {
  return (
    <main className={pageClass}>
      <div className={`${cardClass} text-center`}>
        <h1 className="text-2xl font-semibold text-stone-900 dark:text-stone-50">
          Café Feedback
        </h1>
        <p className="mt-2 text-stone-600 dark:text-stone-400">
          Customers scan a QR code and rate their visit in seconds. You see the
          results for every branch.
        </p>
        <Link href="/signup" className={`mt-6 block ${buttonClass}`}>
          Create an owner account
        </Link>
        <p className="mt-4 text-sm text-stone-600 dark:text-stone-400">
          Already have one?{" "}
          <Link href="/login" className={linkClass}>
            Log in
          </Link>
        </p>
      </div>
    </main>
  );
}
