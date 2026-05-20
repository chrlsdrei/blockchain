"use client";

import { Save } from "lucide-react";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { apiFetch } from "@/lib/client-api";
import type { Election } from "@/lib/app-types";

export default function NewElectionPage() {
  const router = useRouter();
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [startDate, setStartDate] = useState("");
  const [endDate, setEndDate] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);

    try {
      const response = await apiFetch<{ election: Election }>("/api/elections", {
        method: "POST",
        body: JSON.stringify({
          title,
          description,
          startDate: startDate ? new Date(startDate).toISOString() : null,
          endDate: endDate ? new Date(endDate).toISOString() : null,
        }),
      });
      router.push(`/elections/${response.election.id}`);
    } catch (requestError) {
      setError(requestError instanceof Error ? requestError.message : "Failed to create election.");
      setLoading(false);
    }
  }

  return (
    <div className="mx-auto max-w-3xl">
      <h1 className="text-2xl font-semibold">New election</h1>
      <form onSubmit={handleSubmit} className="mt-6 space-y-5 border border-slate-200 bg-white p-5">
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Title</span>
          <input
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            className="h-11 w-full border border-slate-300 px-3 outline-none focus:border-slate-950"
            required
          />
        </label>
        <label className="block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Description</span>
          <textarea
            value={description}
            onChange={(event) => setDescription(event.target.value)}
            className="min-h-28 w-full border border-slate-300 p-3 outline-none focus:border-slate-950"
          />
        </label>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">Start</span>
            <input
              type="datetime-local"
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
              className="h-11 w-full border border-slate-300 px-3 outline-none focus:border-slate-950"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-sm font-medium text-slate-700">End</span>
            <input
              type="datetime-local"
              value={endDate}
              onChange={(event) => setEndDate(event.target.value)}
              className="h-11 w-full border border-slate-300 px-3 outline-none focus:border-slate-950"
            />
          </label>
        </div>
        {error ? <p className="border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{error}</p> : null}
        <button
          type="submit"
          disabled={loading}
          className="inline-flex h-11 items-center gap-2 bg-slate-950 px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          <Save size={16} aria-hidden="true" />
          {loading ? "Creating..." : "Create election"}
        </button>
      </form>
    </div>
  );
}
