"use client";

// Logs the owner out (Better Auth deletes the session and clears the cookie),
// then goes to the login page.
import { useRouter } from "next/navigation";
import { authClient } from "@/lib/auth-client";

export function LogoutButton() {
  const router = useRouter();

  async function logOut() {
    await authClient.signOut();
    router.push("/login");
    router.refresh(); // forget any owner pages the browser had cached
  }

  return (
    <button
      type="button"
      onClick={logOut}
      className="text-sm font-medium text-stone-600 hover:underline dark:text-stone-400"
    >
      Log out
    </button>
  );
}
