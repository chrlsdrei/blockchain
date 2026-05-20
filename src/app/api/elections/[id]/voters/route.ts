import { randomUUID } from "node:crypto";
import { errorResponse, jsonResponse, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const { id } = await context.params;
  const body = await readJson(request);
  const countValue =
    body && typeof body === "object" && "count" in body ? Number((body as { count: unknown }).count) : 1;
  const count = Number.isInteger(countValue) && countValue > 0 ? Math.min(countValue, 100) : 1;

  const election = await prisma.election.findUnique({ where: { id } });
  if (!election) {
    return errorResponse("Election not found.", 404);
  }

  const voters = await prisma.voterToken.createManyAndReturn({
    data: Array.from({ length: count }, () => ({
      token: randomUUID(),
      electionId: id,
    })),
  });

  return jsonResponse({ voters }, 201);
}
