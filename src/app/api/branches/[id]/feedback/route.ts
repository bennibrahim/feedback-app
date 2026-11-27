// GET /api/branches/<branch id>/feedback
// One branch's average rating, number of responses and latest comments.
// Only for the logged-in owner of that branch's business.
import { getOwner } from "@/lib/dal";
import { getBranchFeedback } from "@/lib/feedback-stats";
import { isValidUuid } from "@/lib/validation";

export async function GET(
  _request: Request,
  { params }: RouteContext<"/api/branches/[id]/feedback">,
) {
  const { id: branchId } = await params;
  if (!isValidUuid(branchId)) {
    return Response.json({ error: "Branch ID is not valid." }, { status: 400 });
  }

  try {
    // Who's asking? The business comes from their login, never from the URL.
    const owner = await getOwner();
    if (!owner) {
      return Response.json({ error: "Please log in." }, { status: 401 });
    }

    const data = owner.business
      ? await getBranchFeedback(owner.business.id, branchId)
      : null;
    if (!data) {
      // Same answer whether the branch doesn't exist or belongs to
      // another business, so the API never reveals other businesses' branches.
      return Response.json({ error: "Branch not found." }, { status: 404 });
    }
    return Response.json(data);
  } catch (error) {
    // Log the details for us, but never show database errors to the caller.
    console.error("Failed to load feedback:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
