"use client";

import {
  Copy,
  Download,
  Hammer,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { useParams } from "next/navigation";
import { StatusBadge } from "@/components/status-badge";
import type { Candidate, Election, ElectionStatus, VoterToken } from "@/lib/app-types";
import { apiFetch } from "@/lib/client-api";

type ResultsRow = {
  candidateId: string;
  name: string;
  votes: number;
};

export default function ElectionDetailPage() {
  const params = useParams<{ id: string }>();
  const electionId = params.id;
  const [election, setElection] = useState<Election | null>(null);
  const [results, setResults] = useState<ResultsRow[]>([]);
  const [candidateName, setCandidateName] = useState("");
  const [tokenCount, setTokenCount] = useState(5);
  const [difficulty, setDifficulty] = useState(2);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const candidates = useMemo(() => election?.candidates ?? [], [election?.candidates]);
  const voters = useMemo(() => election?.voters ?? [], [election?.voters]);
  const maxVotes = Math.max(1, ...results.map((result) => result.votes));

  const usedTokens = useMemo(() => voters.filter((token) => token.hasVoted).length, [voters]);

  const loadElection = useCallback(async () => {
    const data = await apiFetch<{ election: Election }>(`/api/elections/${electionId}`);
    setElection(data.election);
  }, [electionId]);

  const loadResults = useCallback(async () => {
    const data = await apiFetch<{ results: ResultsRow[] }>(`/api/elections/${electionId}/results`);
    setResults(data.results);
  }, [electionId]);

  useEffect(() => {
    let ignore = false;

    async function loadPage() {
      try {
        const [electionData, resultsData] = await Promise.all([
          apiFetch<{ election: Election }>(`/api/elections/${electionId}`),
          apiFetch<{ results: ResultsRow[] }>(`/api/elections/${electionId}/results`),
        ]);

        if (!ignore) {
          setElection(electionData.election);
          setResults(resultsData.results);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError instanceof Error ? requestError.message : "Failed to load election.");
        }
      }
    }

    void loadPage();

    return () => {
      ignore = true;
    };
  }, [electionId]);

  async function updateStatus(status: ElectionStatus) {
    setError(null);
    const data = await apiFetch<{ election: Election }>(`/api/elections/${electionId}`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    });
    setElection(data.election);
  }

  async function addCandidate(event: FormEvent) {
    event.preventDefault();
    setError(null);
    await apiFetch<{ candidate: Candidate }>(`/api/elections/${electionId}/candidates`, {
      method: "POST",
      body: JSON.stringify({ name: candidateName }),
    });
    setCandidateName("");
    await loadElection();
  }

  async function removeCandidate(candidateId: string) {
    setError(null);
    await apiFetch(`/api/elections/${electionId}/candidates/${candidateId}`, { method: "DELETE" });
    await loadElection();
  }

  async function generateTokens() {
    setError(null);
    const data = await apiFetch<{ voters: VoterToken[] }>(`/api/elections/${electionId}/voters`, {
      method: "POST",
      body: JSON.stringify({ count: tokenCount }),
    });
    setMessage(`Generated ${data.voters.length} token${data.voters.length === 1 ? "" : "s"}.`);
    await loadElection();
  }

  async function mineVotes() {
    setError(null);
    const data = await apiFetch<{ mined: { persisted: boolean; block: { index: number } } }>(
      `/api/elections/${electionId}/mine`,
      {
        method: "POST",
        body: JSON.stringify({ difficulty }),
      },
    );
    setMessage(`Mined block ${data.mined.block.index}.`);
    await Promise.all([loadElection(), loadResults()]);
  }

  async function copyTokens() {
    await navigator.clipboard.writeText(voters.map((token) => token.token).join("\n"));
    setMessage("Tokens copied.");
  }

  function downloadTokens() {
    const file = new Blob([voters.map((token) => token.token).join("\n")], { type: "text/plain" });
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${election?.title ?? "election"}-tokens.txt`;
    link.click();
    URL.revokeObjectURL(url);
  }

  if (!election) {
    return <div className="mx-auto max-w-7xl text-sm text-slate-500">Loading election...</div>;
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-semibold">{election.title}</h1>
            <StatusBadge status={election.status} />
          </div>
          <p className="mt-2 max-w-3xl text-sm text-slate-500">{election.description ?? "No description"}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["DRAFT", "ACTIVE", "CLOSED"] as ElectionStatus[]).map((status) => (
            <button
              key={status}
              onClick={() => updateStatus(status).catch((requestError) => setError(requestError.message))}
              className={`h-10 border px-3 text-sm font-semibold ${
                election.status === status ? "border-slate-950 bg-slate-950 text-white" : "border-slate-300 bg-white"
              }`}
            >
              {status}
            </button>
          ))}
        </div>
      </div>

      {message ? <div className="border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700">{message}</div> : null}
      {error ? <div className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 lg:grid-cols-[1fr_1fr]">
        <section className="border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-4">
            <h2 className="text-base font-semibold">Candidates</h2>
          </div>
          <form onSubmit={addCandidate} className="flex gap-2 border-b border-slate-100 p-4">
            <input
              value={candidateName}
              onChange={(event) => setCandidateName(event.target.value)}
              placeholder="Candidate name"
              className="h-10 flex-1 border border-slate-300 px-3 outline-none focus:border-slate-950"
            />
            <button className="flex h-10 items-center gap-2 bg-slate-950 px-3 text-sm font-semibold text-white">
              <Plus size={16} aria-hidden="true" />
              Add
            </button>
          </form>
          <div className="divide-y divide-slate-100">
            {candidates.map((candidate) => (
              <div key={candidate.id} className="flex items-center justify-between gap-3 p-4">
                <span className="text-sm font-medium">{candidate.name}</span>
                <button
                  onClick={() => removeCandidate(candidate.id).catch((requestError) => setError(requestError.message))}
                  className="flex size-9 items-center justify-center border border-slate-300 text-slate-600 hover:bg-slate-50"
                  title="Remove candidate"
                >
                  <Trash2 size={16} aria-hidden="true" />
                </button>
              </div>
            ))}
            {candidates.length === 0 ? <p className="p-4 text-sm text-slate-500">No candidates yet.</p> : null}
          </div>
        </section>

        <section className="border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-4">
            <h2 className="text-base font-semibold">Voter tokens</h2>
            <p className="mt-1 text-sm text-slate-500">
              {usedTokens} used of {voters.length}
            </p>
          </div>
          <div className="flex flex-wrap gap-2 border-b border-slate-100 p-4">
            <input
              type="number"
              min={1}
              max={100}
              value={tokenCount}
              onChange={(event) => setTokenCount(Number(event.target.value))}
              className="h-10 w-24 border border-slate-300 px-3 outline-none focus:border-slate-950"
            />
            <button onClick={generateTokens} className="h-10 bg-slate-950 px-3 text-sm font-semibold text-white">
              Generate
            </button>
            <button onClick={copyTokens} className="flex h-10 items-center gap-2 border border-slate-300 bg-white px-3 text-sm font-semibold">
              <Copy size={16} aria-hidden="true" />
              Copy
            </button>
            <button onClick={downloadTokens} className="flex h-10 items-center gap-2 border border-slate-300 bg-white px-3 text-sm font-semibold">
              <Download size={16} aria-hidden="true" />
              Download
            </button>
          </div>
          <div className="max-h-80 divide-y divide-slate-100 overflow-auto">
            {voters.slice(0, 50).map((token) => (
              <div key={token.id} className="grid grid-cols-[1fr_80px] gap-3 p-3">
                <span className="truncate font-mono text-xs text-slate-600">{token.token}</span>
                <span className={token.hasVoted ? "text-xs font-semibold text-emerald-700" : "text-xs text-slate-500"}>
                  {token.hasVoted ? "Used" : "Ready"}
                </span>
              </div>
            ))}
            {voters.length === 0 ? <p className="p-4 text-sm text-slate-500">No tokens generated.</p> : null}
          </div>
        </section>
      </div>

      <section className="border border-slate-200 bg-white">
        <div className="flex flex-col justify-between gap-3 border-b border-slate-200 p-4 sm:flex-row sm:items-center">
          <div>
            <h2 className="text-base font-semibold">Results</h2>
            <p className="mt-1 text-sm text-slate-500">Tallied from mined blockchain transactions.</p>
          </div>
          <div className="flex gap-2">
            <input
              type="number"
              min={1}
              max={6}
              value={difficulty}
              onChange={(event) => setDifficulty(Number(event.target.value))}
              className="h-10 w-20 border border-slate-300 px-3"
              title="Mining difficulty"
            />
            <button onClick={mineVotes} className="flex h-10 items-center gap-2 bg-slate-950 px-3 text-sm font-semibold text-white">
              <Hammer size={16} aria-hidden="true" />
              Mine votes
            </button>
            <button
              onClick={() => loadResults().catch((requestError) => setError(requestError.message))}
              className="flex size-10 items-center justify-center border border-slate-300 bg-white"
              title="Refresh results"
            >
              <RefreshCw size={16} aria-hidden="true" />
            </button>
          </div>
        </div>
        <div className="space-y-4 p-4">
          {results.map((result) => (
            <div key={result.candidateId}>
              <div className="mb-1 flex justify-between text-sm">
                <span className="font-medium">{result.name}</span>
                <span className="text-slate-500">{result.votes}</span>
              </div>
              <div className="h-3 bg-slate-100">
                <div className="h-3 bg-emerald-500" style={{ width: `${(result.votes / maxVotes) * 100}%` }} />
              </div>
            </div>
          ))}
          {results.length === 0 ? <p className="text-sm text-slate-500">No mined votes yet.</p> : null}
        </div>
      </section>
    </div>
  );
}
