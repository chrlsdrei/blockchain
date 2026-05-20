export type ElectionStatus = "DRAFT" | "ACTIVE" | "CLOSED";

export type Candidate = {
  id: string;
  name: string;
  electionId: string;
};

export type VoterToken = {
  id: string;
  token: string;
  electionId: string;
  userId: string | null;
  hasVoted: boolean;
};

export type Election = {
  id: string;
  title: string;
  description: string | null;
  status: ElectionStatus;
  startDate: string | null;
  endDate: string | null;
  createdById: string;
  createdAt: string;
  candidates?: Candidate[];
  voters?: VoterToken[];
  _count?: {
    candidates: number;
    voters: number;
  };
};

export type ChainBlock = {
  index: number;
  timestamp: string;
  transactions: Array<{
    voter_token: string;
    candidate_id: string;
    election_id: string;
    timestamp: string;
  }>;
  previous_hash: string;
  nonce: number;
  hash: string;
};
