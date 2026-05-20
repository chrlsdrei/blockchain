import { errorResponse, jsonResponse, readJson, requireString } from "@/lib/api";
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
  if (!body || typeof body !== "object") {
    return errorResponse("Invalid JSON body.");
  }

  const election = await prisma.election.findUnique({ where: { id } });
  if (!election) {
    return errorResponse("Election not found.", 404);
  }

  try {
    const payload = body as Record<string, unknown>;
    const candidate = await prisma.candidate.create({
      data: {
        name: requireString(payload.name, "name"),
        electionId: id,
      },
    });

    return jsonResponse({ candidate }, 201);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to add candidate.");
  }
}
