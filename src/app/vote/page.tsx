"use client";

import { CheckCircle2, Search, Send } from "lucide-react";
import { FormEvent, useState } from "react";
import type { Candidate, Election } from "@/lib/app-types";
import { apiFetch } from "@/lib/client-api";
import { StatusBadge } from "@/components/status-badge";

type LookupResponse = {
  token: string;
  hasVoted: boolean;
  election: Election & { candidates: Candidate[] };
};

export default function VotePage() {
  const [token, setToken] = useState("");
  const [lookup, setLookup] = useState<LookupResponse | null>(null);
  const [candidateId, setCandidateId] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function lookupToken(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    setMessage(null);
    setLookup(null);

    try {
      const data = await apiFetch<LookupResponse>(`/api/vote/lookup?token=${encodeURIComponent(token)}`);
      setLookup(data);
      setCandidateId(data.election.candidates[0]?.id ?? "");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Could not find token.");
    } finally {
      setLoading(false);
    }
  }

  async function submitVote() {
    if (!lookup) {
      return;
    }

    setLoading(true);
    setError(null);
    setMessage(null);

    try {
      await apiFetch(`/api/elections/${lookup.election.id}/vote`, {
        method: "POST",
        body: JSON.stringify({ voterToken: token, candidateId }),
      });
      setMessage("Your vote was accepted and added to the pending blockchain pool.");
      setLookup(null);
      setCandidateId("");
      setToken("");
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Vote submission failed.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div>
        <h1 className="text-2xl font-semibold">Cast vote</h1>
        <p className="mt-1 text-sm text-slate-500">Enter a voter token, choose a candidate, and submit once.</p>
      </div>

      {message ? (
        <div className="flex gap-3 border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800">
          <CheckCircle2 size={20} aria-hidden="true" />
          <span>{message}</span>
        </div>
      ) : null}
      {error ? <div className="border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">{error}</div> : null}

      <section className="border border-slate-200 bg-white p-5">
        <form onSubmit={lookupToken} className="flex flex-col gap-3 sm:flex-row">
          <input
            value={token}
            onChange={(event) => setToken(event.target.value)}
            placeholder="Voter token"
            className="h-11 flex-1 border border-slate-300 px-3 font-mono text-sm outline-none focus:border-slate-950"
            required
          />
          <button
            disabled={loading}
            className="flex h-11 items-center justify-center gap-2 bg-slate-950 px-4 text-sm font-semibold text-white disabled:opacity-60"
          >
            <Search size={16} aria-hidden="true" />
            {loading ? "Checking..." : "Find ballot"}
          </button>
        </form>
      </section>

      {lookup ? (
        <section className="border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-lg font-semibold">{lookup.election.title}</h2>
              <StatusBadge status={lookup.election.status} />
            </div>
            <p className="mt-2 text-sm text-slate-500">
              {lookup.hasVoted ? "This token has already voted." : lookup.election.description ?? "Select one candidate."}
            </p>
          </div>

          <div className="space-y-3 p-5">
            {lookup.election.candidates.map((candidate) => (
              <label
                key={candidate.id}
                className={`flex min-h-14 items-center gap-3 border p-3 ${
                  candidateId === candidate.id ? "border-slate-950 bg-slate-50" : "border-slate-200"
                }`}
              >
                <input
                  type="radio"
                  name="candidate"
                  value={candidate.id}
                  checked={candidateId === candidate.id}
                  onChange={() => setCandidateId(candidate.id)}
                  className="size-4"
                />
                <span className="text-sm font-semibold">{candidate.name}</span>
              </label>
            ))}
          </div>

          <div className="border-t border-slate-200 p-5">
            <button
              onClick={submitVote}
              disabled={loading || lookup.hasVoted || lookup.election.status !== "ACTIVE" || !candidateId}
              className="flex h-11 items-center gap-2 bg-slate-950 px-4 text-sm font-semibold text-white disabled:opacity-50"
            >
              <Send size={16} aria-hidden="true" />
              Submit vote
            </button>
          </div>
        </section>
      ) : null}
    </div>
  );
}
