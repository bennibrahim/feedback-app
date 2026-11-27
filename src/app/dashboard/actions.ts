"use server";

// Server Actions for the dashboard: functions the browser can call, which run
// on the server. (Next.js also checks they're called from our own site.)
import { redirect } from "next/navigation";
import { requireOwner } from "@/lib/dal";
import { prisma } from "@/lib/db";
import { validateBusinessSetup } from "@/lib/validation";

export type SetupState = {
  error: string | null;
  // What the owner typed, so the form keeps it if there's an error.
  businessName: string;
  branchNames: string;
};

// Sign-up step 2: creates the logged-in owner's café and its branches.
export async function setUpBusiness(
  _previous: SetupState,
  formData: FormData,
): Promise<SetupState> {
  const owner = await requireOwner();
  if (owner.business) redirect("/dashboard"); // already set up

  const businessName = formData.get("businessName");
  const branchNames = formData.get("branchNames");
  const typed = {
    businessName: typeof businessName === "string" ? businessName : "",
    branchNames: typeof branchNames === "string" ? branchNames : "",
  };

  const result = validateBusinessSetup(businessName, branchNames);
  if (!result.ok) return { error: result.error, ...typed };

  try {
    // The business and all its branches are saved together (one transaction).
    await prisma.business.create({
      data: {
        name: result.data.businessName,
        ownerId: owner.user.id,
        branches: {
          create: result.data.branchNames.map((name) => ({ name })),
        },
      },
    });
  } catch (error) {
    console.error("Failed to set up business:", error);
    return { error: "Couldn't save your café. Please try again.", ...typed };
  }

  // Outside the try: redirect() works by throwing, so it mustn't be caught.
  redirect("/dashboard");
}
