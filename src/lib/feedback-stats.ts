// Feedback numbers for one branch, used by the owner dashboard and by
// GET /api/branches/[id]/feedback. Both call this, so the logic lives in one place.
//
// Every query includes the business id. Branch ids are printed on every
// table, so they're public; requiring the business id as well means one
// business can never read another business's feedback.
import { prisma } from "@/lib/db";

const LATEST_COMMENTS_COUNT = 5;

export type BranchFeedback = {
  branch: { id: string; name: string };
  averageRating: number | null; // null when there's no feedback yet
  responseCount: number;
  latestComments: {
    id: string;
    rating: number;
    comment: string;
    createdAt: Date;
  }[];
};

// Returns null if the branch doesn't exist OR belongs to another business.
// Callers show the same "not found" in both cases, so nothing is revealed.
export async function getBranchFeedback(
  businessId: string,
  branchId: string,
): Promise<BranchFeedback | null> {
  const branch = await prisma.branch.findFirst({
    where: { id: branchId, businessId },
    select: { id: true, name: true },
  });
  if (!branch) return null;

  // Feedback for this branch, and only while it belongs to this business.
  const thisBranchOnly = { branchId: branch.id, branch: { businessId } };

  // Run both queries at the same time.
  const [stats, latest] = await Promise.all([
    prisma.feedback.aggregate({
      where: thisBranchOnly,
      _avg: { rating: true },
      _count: true,
    }),
    // Uses the (branch_id, created_at) index, so it stays fast with many rows.
    prisma.feedback.findMany({
      where: { ...thisBranchOnly, comment: { not: null } },
      orderBy: { createdAt: "desc" },
      take: LATEST_COMMENTS_COUNT,
      select: { id: true, rating: true, comment: true, createdAt: true },
    }),
  ]);

  return {
    branch,
    averageRating: stats._avg.rating,
    responseCount: stats._count,
    latestComments: latest.map((feedback) => ({
      ...feedback,
      comment: feedback.comment ?? "", // never empty here: the query skips rows without a comment
    })),
  };
}
