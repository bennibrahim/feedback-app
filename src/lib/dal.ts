// Data Access Layer: the one place that answers "who's logged in, and which
// business is theirs?". Every owner page and owner API calls this, so the
// "only your own business" rule lives in one spot (the Next.js docs recommend this).
import { cache } from "react";
import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { auth } from "@/lib/auth";
import { prisma } from "@/lib/db";

// The logged-in owner and their business, or null if nobody is logged in.
// business is null if they signed up but haven't set up their café yet.
// cache(): if several parts of one page ask, the database is only asked once.
export const getOwner = cache(async () => {
  // Reads the login cookie from this request. (This also makes the page
  // render per visit: Next.js can't prerender anything that needs cookies.)
  const session = await auth.api.getSession({ headers: await headers() });
  if (!session) return null;

  const business = await prisma.business.findUnique({
    where: { ownerId: session.user.id },
    select: { id: true, name: true },
  });
  return { user: session.user, business };
});

// For owner pages: sends logged-out visitors to the login page.
export async function requireOwner() {
  const owner = await getOwner();
  if (!owner) redirect("/login");
  return owner;
}
