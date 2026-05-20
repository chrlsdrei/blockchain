"use client";

import { LogIn } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";
import { useRouter } from "next/navigation";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { setStoredAccessToken, syncCurrentUser } from "@/lib/client-api";

export default function LoginPage() {
  const router = useRouter();
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setLoading(true);
    setMessage(null);

    const supabase = createSupabaseBrowserClient();
    const { data, error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
      setMessage(error.message);
      setLoading(false);
      return;
    }

    setStoredAccessToken(data.session?.access_token ?? null);
    await syncCurrentUser();
    router.push("/dashboard");
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <form onSubmit={handleSubmit} className="w-full max-w-md border border-slate-200 bg-white p-6 shadow-sm">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex size-10 items-center justify-center bg-slate-950 text-white">
            <LogIn size={20} aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-semibold text-slate-950">Sign in</h1>
            <p className="text-sm text-slate-500">Use your Supabase account.</p>
          </div>
        </div>

        <label className="mb-4 block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Email</span>
          <input
            type="email"
            value={email}
            onChange={(event) => setEmail(event.target.value)}
            className="h-11 w-full border border-slate-300 px-3 outline-none focus:border-slate-950"
            required
          />
        </label>

        <label className="mb-5 block">
          <span className="mb-1 block text-sm font-medium text-slate-700">Password</span>
          <input
            type="password"
            value={password}
            onChange={(event) => setPassword(event.target.value)}
            className="h-11 w-full border border-slate-300 px-3 outline-none focus:border-slate-950"
            required
          />
        </label>

        {message ? <p className="mb-4 border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">{message}</p> : null}

        <button
          type="submit"
          disabled={loading}
          className="flex h-11 w-full items-center justify-center bg-slate-950 px-4 text-sm font-semibold text-white disabled:opacity-60"
        >
          {loading ? "Signing in..." : "Sign in"}
        </button>

        <p className="mt-4 text-sm text-slate-500">
          Need an account?{" "}
          <Link href="/register" className="font-semibold text-slate-950">
            Register
          </Link>
        </p>
      </form>
    </div>
  );
}
