import { ElectionStatus } from "@/generated/prisma/enums";
import { errorResponse, jsonResponse, parseDate, readJson } from "@/lib/api";
import { getCurrentUser, requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ id: string }>;
};

export async function GET(request: Request, context: RouteContext) {
  const { id } = await context.params;
  const user = await getCurrentUser(request);
  const includeAdminData = user?.role === "ADMIN";

  const election = await prisma.election.findUnique({
    where: { id },
    include: {
      candidates: true,
      voters: includeAdminData,
      createdBy: {
        select: { id: true, name: true, email: true },
      },
    },
  });

  if (!election) {
    return errorResponse("Election not found.", 404);
  }

  return jsonResponse({ election });
}

export async function PATCH(request: Request, context: RouteContext) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const { id } = await context.params;
  const body = await readJson(request);
  if (!body || typeof body !== "object") {
    return errorResponse("Invalid JSON body.");
  }

  const payload = body as Record<string, unknown>;
  const data: {
    title?: string;
    description?: string | null;
    status?: ElectionStatus;
    startDate?: Date | null;
    endDate?: Date | null;
  } = {};

  try {
    if (typeof payload.title === "string") {
      data.title = payload.title.trim();
    }

    if ("description" in payload) {
      data.description = typeof payload.description === "string" ? payload.description : null;
    }

    if (typeof payload.status === "string") {
      if (!Object.values(ElectionStatus).includes(payload.status as ElectionStatus)) {
        return errorResponse("Invalid election status.");
      }
      data.status = payload.status as ElectionStatus;
    }

    if ("startDate" in payload) {
      data.startDate = parseDate(payload.startDate);
    }

    if ("endDate" in payload) {
      data.endDate = parseDate(payload.endDate);
    }

    const election = await prisma.election.update({
      where: { id },
      data,
      include: { candidates: true, voters: true },
    });

    return jsonResponse({ election });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to update election.");
  }
}
