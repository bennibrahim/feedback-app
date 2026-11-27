// POST /api/feedback
// Saves one customer's rating (and optional comment) for one branch.
import { prisma } from "@/lib/db";
import { validateFeedback } from "@/lib/validation";

export async function POST(request: Request) {
  // 1. Read the body. Anything that isn't JSON is rejected.
  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return Response.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }

  // 2. Check the input on the server. Never trust what the browser sends.
  const result = validateFeedback(body);
  if (!result.ok) {
    return Response.json({ error: result.error }, { status: 400 });
  }
  const { branchId, rating, comment } = result.data;

  try {
    // 3. The branch must exist. A branch belongs to exactly one business,
    //    so this request can only ever touch that one business's data.
    const branch = await prisma.branch.findUnique({
      where: { id: branchId },
      select: { id: true },
    });
    if (!branch) {
      return Response.json({ error: "Branch not found." }, { status: 404 });
    }

    // 4. Save the feedback.
    await prisma.feedback.create({
      data: { branchId: branch.id, rating, comment },
    });
    return Response.json({ ok: true }, { status: 201 });
  } catch (error) {
    // Log the details for us, but never show database errors to the visitor.
    console.error("Failed to save feedback:", error);
    return Response.json(
      { error: "Something went wrong. Please try again." },
      { status: 500 },
    );
  }
}
