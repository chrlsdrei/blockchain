"use client";

import { Search } from "lucide-react";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { StatusBadge } from "@/components/status-badge";
import type { Election } from "@/lib/app-types";
import { apiFetch } from "@/lib/client-api";

export default function ElectionsPage() {
  const [elections, setElections] = useState<Election[]>([]);
  const [query, setQuery] = useState("");
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiFetch<{ elections: Election[] }>("/api/elections")
      .then((data) => setElections(data.elections))
      .catch((requestError) => setError(requestError.message));
  }, []);

  const filtered = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) {
      return elections;
    }
    return elections.filter((election) => election.title.toLowerCase().includes(normalized));
  }, [elections, query]);

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold">Elections</h1>
          <p className="mt-1 text-sm text-slate-500">Create, monitor, and manage voting rounds.</p>
        </div>
        <Link href="/elections/new" className="bg-slate-950 px-4 py-2 text-sm font-semibold text-white">
          New election
        </Link>
      </div>

      <label className="flex h-11 max-w-md items-center gap-2 border border-slate-300 bg-white px-3">
        <Search size={18} className="text-slate-400" aria-hidden="true" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder="Search elections"
          className="w-full outline-none"
        />
      </label>

      {error ? <div className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <div className="overflow-hidden border border-slate-200 bg-white">
        <div className="grid grid-cols-[1fr_110px_110px] border-b border-slate-200 bg-slate-50 px-4 py-3 text-xs font-semibold uppercase text-slate-500 md:grid-cols-[1fr_130px_130px_120px]">
          <span>Election</span>
          <span>Status</span>
          <span>Candidates</span>
          <span className="hidden md:block">Tokens</span>
        </div>
        <div className="divide-y divide-slate-100">
          {filtered.map((election) => (
            <Link
              href={`/elections/${election.id}`}
              key={election.id}
              className="grid grid-cols-[1fr_110px_110px] items-center px-4 py-4 hover:bg-slate-50 md:grid-cols-[1fr_130px_130px_120px]"
            >
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-slate-950">{election.title}</p>
                <p className="mt-1 truncate text-xs text-slate-500">{election.description ?? "No description"}</p>
              </div>
              <StatusBadge status={election.status} />
              <span className="text-sm text-slate-600">{election._count?.candidates ?? 0}</span>
              <span className="hidden text-sm text-slate-600 md:block">{election._count?.voters ?? 0}</span>
            </Link>
          ))}
          {filtered.length === 0 ? <p className="p-4 text-sm text-slate-500">No matching elections.</p> : null}
        </div>
      </div>
    </div>
  );
}
