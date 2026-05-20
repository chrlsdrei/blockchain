import { errorResponse, jsonResponse, readJson } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { mineBlockchainVotes } from "@/lib/blockchain-service";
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
  const election = await prisma.election.findUnique({ where: { id } });
  if (!election) {
    return errorResponse("Election not found.", 404);
  }

  const body = await readJson(request);
  const difficulty =
    body && typeof body === "object" && "difficulty" in body
      ? Number((body as { difficulty: unknown }).difficulty)
      : 4;

  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 6) {
    return errorResponse("difficulty must be an integer from 1 to 6.");
  }

  try {
    const mined = await mineBlockchainVotes(difficulty);
    return jsonResponse({ mined });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to mine votes.", 502);
  }
}
