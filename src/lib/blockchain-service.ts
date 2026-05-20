import axios from "axios";
import { env } from "@/lib/env";

const blockchainApi = axios.create({
  baseURL: env.fastApiBaseUrl,
  timeout: 30000,
});

function getErrorMessage(error: unknown) {
  if (axios.isAxiosError(error)) {
    const detail = error.response?.data?.detail ?? error.response?.data?.error;
    return typeof detail === "string" ? detail : error.message;
  }

  return error instanceof Error ? error.message : "Blockchain service request failed.";
}

export async function submitBlockchainVote(input: {
  voterToken: string;
  candidateId: string;
  electionId: string;
}) {
  try {
    const response = await blockchainApi.post("/api/vote", {
      voter_token: input.voterToken,
      candidate_id: input.candidateId,
      election_id: input.electionId,
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

export async function mineBlockchainVotes(difficulty = 4) {
  try {
    const response = await blockchainApi.post("/api/mine", { difficulty });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

export async function getBlockchainChain() {
  try {
    const response = await blockchainApi.get("/api/chain");
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

export async function validateBlockchainChain(difficulty = 0) {
  try {
    const response = await blockchainApi.get("/api/chain/validate", {
      params: { difficulty },
    });
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}

export async function getBlockchainResults(electionId: string) {
  try {
    const response = await blockchainApi.get(`/api/results/${electionId}`);
    return response.data;
  } catch (error) {
    throw new Error(getErrorMessage(error));
  }
}
