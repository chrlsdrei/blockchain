import { errorResponse, jsonResponse } from "@/lib/api";
import { getCurrentUser } from "@/lib/auth";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  const user = await getCurrentUser(request);

  if (!user) {
    return errorResponse("Authentication required.", 401);
  }

  return jsonResponse({ user });
}
