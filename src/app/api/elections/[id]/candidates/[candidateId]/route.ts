import { errorResponse, jsonResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string; candidateId: string }>;
};

export async function DELETE(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const { id, candidateId } = await context.params;
  const candidate = await prisma.candidate.findFirst({
    where: { id: candidateId, electionId: id },
  });

  if (!candidate) {
    return errorResponse("Candidate not found.", 404);
  }

  await prisma.candidate.delete({ where: { id: candidateId } });
  return jsonResponse({ deleted: true });
}
