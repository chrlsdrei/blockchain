import axios from "axios";
import { errorResponse, jsonResponse } from "@/lib/api";
import { env } from "@/lib/env";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type RouteContext = {
  params: Promise<{ blockIndex: string }>;
};

export async function POST(_request: Request, context: RouteContext) {
  const { blockIndex } = await context.params;
  const index = Number(blockIndex);

  if (!Number.isInteger(index) || index < 0) {
    return errorResponse("blockIndex must be a non-negative integer.");
  }

  try {
    const response = await axios.post(`${env.fastApiBaseUrl}/api/tamper/${index}`);
    return jsonResponse(response.data);
  } catch (error) {
    if (axios.isAxiosError(error)) {
      const detail = error.response?.data?.detail;
      return errorResponse(typeof detail === "string" ? detail : error.message, error.response?.status ?? 502);
    }

    return errorResponse("Failed to tamper with block.", 502);
  }
}
