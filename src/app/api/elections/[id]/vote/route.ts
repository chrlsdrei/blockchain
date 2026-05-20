import { ElectionStatus } from "@/generated/prisma/enums";
import { errorResponse, jsonResponse, readJson, requireString } from "@/lib/api";
import { submitBlockchainVote } from "@/lib/blockchain-service";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function POST(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return errorResponse("Invalid JSON body.");
  }

  try {
    const payload = body as Record<string, unknown>;
    const token = requireString(payload.voterToken ?? payload.token, "voterToken");
    const candidateId = requireString(payload.candidateId, "candidateId");

    const voterToken = await prisma.voterToken.findUnique({
      where: { token },
      include: { election: true },
    });

    if (!voterToken || voterToken.electionId !== id) {
      return errorResponse("Invalid voter token.", 404);
    }

    if (voterToken.hasVoted) {
      return errorResponse("This voter token has already been used.", 409);
    }

    if (voterToken.election.status !== ElectionStatus.ACTIVE) {
      return errorResponse("Election is not active.", 400);
    }

    const candidate = await prisma.candidate.findFirst({
      where: { id: candidateId, electionId: id },
    });

    if (!candidate) {
      return errorResponse("Candidate not found for this election.", 404);
    }

    const blockchainResponse = await submitBlockchainVote({
      voterToken: token,
      candidateId,
      electionId: id,
    });

    const updatedToken = await prisma.voterToken.update({
      where: { token },
      data: { hasVoted: true },
    });

    return jsonResponse({
      message: "Vote accepted.",
      voterToken: updatedToken,
      blockchain: blockchainResponse,
    });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to submit vote.");
  }
}
