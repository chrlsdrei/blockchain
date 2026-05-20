import { errorResponse, jsonResponse } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";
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
