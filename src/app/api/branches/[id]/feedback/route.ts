// GET /api/branches/<branch id>/feedback?businessId=<business id>
// One branch's average rating, number of responses and latest comments.
import { getBranchFeedback } from "@/lib/feedback-stats";
import { isValidUuid } from "@/lib/validation";

export async function GET(
  request: Request,
  { params }: RouteContext<"/api/branches/[id]/feedback">,
) {
  const { id: branchId } = await params;
  // Branch ids are printed on every table, so anyone can know one.
  // The business id is the owner's key (v1 has no login), so it's required too.
  const businessId = new URL(request.url).searchParams.get("businessId");

  if (!isValidUuid(branchId)) {
    return Response.json({ error: "Branch ID is not valid." }, { status: 400 });
  }
  if (!isValidUuid(businessId)) {
    return Response.json(
      { error: "businessId is missing or not valid." },
      { status: 400 },
    );
  }

  try {
    const data = await getBranchFeedback(businessId, branchId);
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
