// Shared Tailwind classes for the owner forms (sign-up, login, café setup),
// so the forms look the same and each form file stays short.

export const pageClass =
  "flex flex-1 items-center justify-center bg-stone-100 p-4 font-sans dark:bg-stone-950";

export const cardClass =
  "w-full max-w-sm rounded-3xl bg-white p-6 shadow-sm ring-1 ring-stone-200 sm:p-8 dark:bg-stone-900 dark:ring-stone-800";

export const labelClass =
  "block text-sm font-medium text-stone-700 dark:text-stone-300";

export const inputClass =
  "mt-1 block w-full rounded-xl border border-stone-300 bg-white px-3 py-2 text-base text-stone-900 focus:border-amber-600 focus:ring-2 focus:ring-amber-600/30 focus:outline-none dark:border-stone-700 dark:bg-stone-950 dark:text-stone-100";

export const buttonClass =
  "w-full rounded-xl bg-amber-700 px-4 py-3 text-base font-semibold text-white transition hover:bg-amber-800 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 disabled:cursor-not-allowed disabled:bg-stone-200 disabled:text-stone-500 dark:disabled:bg-stone-800";

export const errorClass = "text-center text-sm text-red-700 dark:text-red-400";

export const linkClass =
  "font-medium text-amber-700 hover:underline dark:text-amber-400";
