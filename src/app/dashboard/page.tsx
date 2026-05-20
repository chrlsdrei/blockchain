"use client";

import { Activity, Blocks, CheckCircle2, ClipboardCheck, Vote } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import type { ChainBlock, Election } from "@/lib/app-types";
import { apiFetch } from "@/lib/client-api";
import { StatusBadge } from "@/components/status-badge";

export default function DashboardPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [chain, setChain] = useState<ChainBlock[]>([]);
  const [valid, setValid] = useState<boolean | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    Promise.all([
      apiFetch<{ elections: Election[] }>("/api/elections"),
      apiFetch<{ chain: ChainBlock[] }>("/api/blockchain/chain"),
      apiFetch<{ valid: boolean }>("/api/blockchain/validate"),
    ])
      .then(([electionData, chainData, validation]) => {
        setElections(electionData.elections);
        setChain(chainData.chain);
        setValid(validation.valid);
      })
      .catch((requestError) => setError(requestError.message));
  }, []);

  const stats = useMemo(() => {
    const totalVotes = chain.reduce((sum, block) => sum + block.transactions.length, 0);
    return {
      elections: elections.length,
      active: elections.filter((election) => election.status === "ACTIVE").length,
      votes: totalVotes,
      blocks: chain.length,
    };
  }, [chain, elections]);

  return (
    <div className="mx-auto max-w-7xl space-y-6">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold text-slate-950">Dashboard</h1>
          <p className="mt-1 text-sm text-slate-500">Election activity and blockchain health at a glance.</p>
        </div>
        <div className="flex gap-2">
          <Link href="/elections/new" className="bg-slate-950 px-4 py-2 text-sm font-semibold text-white">
            Create election
          </Link>
          <Link href="/explorer" className="border border-slate-300 bg-white px-4 py-2 text-sm font-semibold">
            View chain
          </Link>
        </div>
      </div>

      {error ? <div className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <div className="grid gap-4 md:grid-cols-4">
        <Metric icon={ClipboardCheck} label="Elections" value={stats.elections} />
        <Metric icon={Activity} label="Active" value={stats.active} />
        <Metric icon={Vote} label="Votes mined" value={stats.votes} />
        <Metric icon={Blocks} label="Blocks" value={stats.blocks} />
      </div>

      <div className="grid gap-4 lg:grid-cols-[1.4fr_0.8fr]">
        <section className="border border-slate-200 bg-white">
          <div className="border-b border-slate-200 p-4">
            <h2 className="text-base font-semibold">Recent elections</h2>
          </div>
          <div className="divide-y divide-slate-100">
            {elections.slice(0, 5).map((election) => (
              <Link
                key={election.id}
                href={`/elections/${election.id}`}
                className="flex items-center justify-between gap-4 p-4 hover:bg-slate-50"
              >
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-slate-950">{election.title}</p>
                  <p className="mt-1 text-xs text-slate-500">
                    {election._count?.candidates ?? election.candidates?.length ?? 0} candidates
                  </p>
                </div>
                <StatusBadge status={election.status} />
              </Link>
            ))}
            {elections.length === 0 ? <p className="p-4 text-sm text-slate-500">No elections yet.</p> : null}
          </div>
        </section>

        <section className="border border-slate-200 bg-white p-4">
          <div className="flex items-center gap-3">
            <CheckCircle2 className={valid ? "text-emerald-600" : "text-slate-400"} size={28} aria-hidden="true" />
            <div>
              <h2 className="text-base font-semibold">Chain status</h2>
              <p className="text-sm text-slate-500">{valid === null ? "Checking..." : valid ? "Valid" : "Needs review"}</p>
            </div>
          </div>
          <div className="mt-5 space-y-3">
            {chain.slice(-3).map((block) => (
              <div key={block.index} className="border border-slate-200 p-3">
                <div className="flex justify-between text-sm">
                  <span className="font-semibold">Block {block.index}</span>
                  <span className="text-slate-500">{block.transactions.length} tx</span>
                </div>
                <p className="mt-2 truncate font-mono text-xs text-slate-500">{block.hash}</p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}

function Metric({
  icon: Icon,
  label,
  value,
}: {
  icon: typeof ClipboardCheck;
  label: string;
  value: number;
}) {
  return (
    <div className="border border-slate-200 bg-white p-4">
      <div className="flex items-center justify-between">
        <span className="text-sm font-medium text-slate-500">{label}</span>
        <Icon size={18} className="text-slate-400" aria-hidden="true" />
      </div>
      <p className="mt-3 text-3xl font-semibold text-slate-950">{value}</p>
    </div>
  );
}
