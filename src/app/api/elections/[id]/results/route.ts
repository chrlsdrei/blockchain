import { errorResponse, jsonResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { getBlockchainResults } from "@/lib/blockchain-service";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const { id } = await context.params;
  const election = await prisma.election.findUnique({
    where: { id },
    include: { candidates: true },
  });

  if (!election) {
    return errorResponse("Election not found.", 404);
  }

  try {
    const blockchainResults = await getBlockchainResults(id);
    const counts = blockchainResults.results as Record<string, number>;
    const results = election.candidates.map((candidate) => ({
      candidateId: candidate.id,
      name: candidate.name,
      votes: counts[candidate.id] ?? 0,
    }));

    return jsonResponse({ electionId: id, results });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to fetch results.", 502);
  }
}
