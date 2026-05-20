import { NextRequest } from "next/server";
import { errorResponse, jsonResponse } from "@/lib/api";
import { validateBlockchainChain } from "@/lib/blockchain-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const difficulty = Number(request.nextUrl.searchParams.get("difficulty") ?? 4);

  if (!Number.isInteger(difficulty) || difficulty < 1 || difficulty > 6) {
    return errorResponse("difficulty must be an integer from 1 to 6.");
  }

  try {
    const validation = await validateBlockchainChain(difficulty);
    return jsonResponse(validation);
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to validate blockchain.", 502);
  }
}
