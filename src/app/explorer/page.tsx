"use client";

import { AlertTriangle, CheckCircle2, ChevronDown, RefreshCw, ShieldAlert } from "lucide-react";
import { useEffect, useState } from "react";
import type { ChainBlock } from "@/lib/app-types";
import { apiFetch } from "@/lib/client-api";

type Validation = {
  valid: boolean;
  error?: string | null;
  broken_block_index?: number | null;
};

export default function ExplorerPage() {
  const [chain, setChain] = useState<ChainBlock[]>([]);
  const [validation, setValidation] = useState<Validation | null>(null);
  const [expanded, setExpanded] = useState<number | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function refresh() {
    setError(null);
    const [chainData, validationData] = await Promise.all([
      apiFetch<{ chain: ChainBlock[] }>("/api/blockchain/chain"),
      apiFetch<Validation>("/api/blockchain/validate"),
    ]);
    setChain(chainData.chain);
    setValidation(validationData);
  }

  useEffect(() => {
    let ignore = false;

    async function loadExplorer() {
      try {
        const [chainData, validationData] = await Promise.all([
          apiFetch<{ chain: ChainBlock[] }>("/api/blockchain/chain"),
          apiFetch<Validation>("/api/blockchain/validate"),
        ]);

        if (!ignore) {
          setChain(chainData.chain);
          setValidation(validationData);
        }
      } catch (requestError) {
        if (!ignore) {
          setError(requestError instanceof Error ? requestError.message : "Failed to load blockchain.");
        }
      }
    }

    void loadExplorer();

    return () => {
      ignore = true;
    };
  }, []);

  async function tamper(blockIndex: number) {
    setError(null);
    await apiFetch(`/api/blockchain/tamper/${blockIndex}`, { method: "POST" });
    await refresh();
  }

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold">Block explorer</h1>
          <p className="mt-1 text-sm text-slate-500">Inspect mined vote blocks and verify tamper detection.</p>
        </div>
        <button
          onClick={() => refresh().catch((requestError) => setError(requestError.message))}
          className="flex h-10 items-center gap-2 border border-slate-300 bg-white px-3 text-sm font-semibold"
        >
          <RefreshCw size={16} aria-hidden="true" />
          Refresh
        </button>
      </div>

      {error ? <div className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</div> : null}

      <section
        className={`flex items-center gap-3 border p-4 ${
          validation?.valid === false ? "border-rose-200 bg-rose-50" : "border-emerald-200 bg-emerald-50"
        }`}
      >
        {validation?.valid === false ? (
          <AlertTriangle size={24} className="text-rose-600" aria-hidden="true" />
        ) : (
          <CheckCircle2 size={24} className="text-emerald-600" aria-hidden="true" />
        )}
        <div>
          <h2 className="text-sm font-semibold">
            {validation?.valid === false ? "Chain validation failed" : "Chain is valid"}
          </h2>
          <p className="text-sm text-slate-600">
            {validation?.error ?? `${chain.length} block${chain.length === 1 ? "" : "s"} loaded.`}
          </p>
        </div>
      </section>

      <div className="space-y-4">
        {chain.map((block, index) => {
          const broken = validation?.broken_block_index === block.index;
          return (
            <article
              key={block.index}
              className={`border bg-white ${broken ? "border-rose-300 ring-2 ring-rose-100" : "border-slate-200"}`}
            >
              <button
                onClick={() => setExpanded(expanded === block.index ? null : block.index)}
                className="flex w-full items-center justify-between gap-4 p-4 text-left"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-3">
                    <h2 className="text-base font-semibold">Block {block.index}</h2>
                    <span className="border border-slate-200 bg-slate-50 px-2 py-1 text-xs text-slate-600">
                      {block.transactions.length} transactions
                    </span>
                    {broken ? (
                      <span className="border border-rose-200 bg-rose-50 px-2 py-1 text-xs font-semibold text-rose-700">
                        Broken
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-2 truncate font-mono text-xs text-slate-500">{block.hash}</p>
                </div>
                <ChevronDown size={20} className="shrink-0 text-slate-400" aria-hidden="true" />
              </button>

              {expanded === block.index ? (
                <div className="border-t border-slate-100 p-4">
                  <dl className="grid gap-3 text-sm md:grid-cols-2">
                    <HashRow label="Previous hash" value={block.previous_hash} />
                    <HashRow label="Hash" value={block.hash} />
                    <HashRow label="Nonce" value={String(block.nonce)} />
                    <HashRow label="Timestamp" value={new Date(block.timestamp).toLocaleString()} />
                  </dl>
                  <div className="mt-5">
                    <h3 className="mb-2 text-sm font-semibold">Transactions</h3>
                    <div className="divide-y divide-slate-100 border border-slate-200">
                      {block.transactions.map((transaction, transactionIndex) => (
                        <div key={`${block.index}-${transactionIndex}`} className="grid gap-2 p-3 text-xs md:grid-cols-3">
                          <span className="truncate font-mono">{transaction.voter_token}</span>
                          <span className="truncate">{transaction.candidate_id}</span>
                          <span className="truncate">{transaction.election_id}</span>
                        </div>
                      ))}
                      {block.transactions.length === 0 ? <p className="p-3 text-sm text-slate-500">No transactions.</p> : null}
                    </div>
                  </div>
                  {index > 0 ? (
                    <button
                      onClick={() => tamper(block.index).catch((requestError) => setError(requestError.message))}
                      className="mt-4 flex h-10 items-center gap-2 border border-rose-300 bg-white px-3 text-sm font-semibold text-rose-700 hover:bg-rose-50"
                    >
                      <ShieldAlert size={16} aria-hidden="true" />
                      Tamper demo
                    </button>
                  ) : null}
                </div>
              ) : null}
            </article>
          );
        })}
      </div>
    </div>
  );
}

function HashRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs font-semibold uppercase text-slate-500">{label}</dt>
      <dd className="mt-1 break-all font-mono text-xs text-slate-700">{value}</dd>
    </div>
  );
}
