import { errorResponse, jsonResponse } from "@/lib/api";
import { requireAdmin } from "@/lib/auth";
import { getBlockchainChain } from "@/lib/blockchain-service";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const auth = await requireAdmin(request);
  if (!auth.user) {
    return errorResponse(auth.error, auth.status);
  }

  try {
    const chain = await getBlockchainChain();
    return jsonResponse({ chain });
  } catch (error) {
    return errorResponse(error instanceof Error ? error.message : "Failed to fetch blockchain.", 502);
  }
}
