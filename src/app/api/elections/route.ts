import { ElectionStatus } from "@/generated/prisma/enums";
import { errorResponse, jsonResponse, parseDate, readJson, requireString } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const elections = await prisma.election.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      candidates: true,
      _count: {
        select: {
          candidates: true,
          voters: true,
        },
      },
    },
  });

  return jsonResponse({ elections });
}

export async function POST(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return errorResponse("Invalid JSON body.");
  }

  try {
    const payload = body as Record<string, unknown>;
    const election = await prisma.election.create({
      data: {
        title: requireString(payload.title, "title"),
        description: typeof payload.description === "string" ? payload.description : null,
        status: ElectionStatus.DRAFT,
        startDate: parseDate(payload.startDate),
        endDate: parseDate(payload.endDate),
        createdById: auth.user.id,
      },
      include: { candidates: true, voters: true },
    });

    return jsonResponse({ election }, 201);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to create election.");
  }
}
