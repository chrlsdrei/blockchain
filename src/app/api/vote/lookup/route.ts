import { NextRequest } from "next/server";
import { errorResponse, jsonResponse } from "@/lib/api";
import { prisma } from "@/lib/prisma";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const token = request.nextUrl.searchParams.get("token")?.trim();

  if (!token) {
    return errorResponse("token is required.");
  }

  const voterToken = await prisma.voterToken.findUnique({
    where: { token },
    include: {
      election: {
        include: { candidates: true },
      },
    },
  });

  if (!voterToken) {
    return errorResponse("Invalid voter token.", 404);
  }

  return jsonResponse({
    token: voterToken.token,
    hasVoted: voterToken.hasVoted,
    election: voterToken.election,
  });
}
