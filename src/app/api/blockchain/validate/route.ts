import { NextRequest } from "next/server";
import { errorResponse, jsonResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { validateBlockchainChain } from "@/lib/blockchain-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  const difficulty = Number(request.nextUrl.searchParams.get("difficulty") ?? 0);

  if (!Number.isInteger(difficulty) || difficulty < 0 || difficulty > 6) {
    return errorResponse("difficulty must be an integer from 0 to 6.");
  }

  try {
    const validation = await validateBlockchainChain(difficulty);
    return jsonResponse(validation);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to validate blockchain.", 502);
  }
}
