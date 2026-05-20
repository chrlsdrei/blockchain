"use client";

import {
  BarChart3,
  Blocks,
  ClipboardCheck,
  LayoutDashboard,
  LogIn,
  LogOut,
  PlusCircle,
  Vote,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { ReactNode, useEffect, useState } from "react";
import { createSupabaseBrowserClient } from "@/lib/supabase";
import { setStoredAccessToken, syncCurrentUser } from "@/lib/client-api";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, adminOnly: true },
  { href: "/elections", label: "Elections", icon: ClipboardCheck, adminOnly: true },
  { href: "/elections/new", label: "New Election", icon: PlusCircle, adminOnly: true },
  { href: "/vote", label: "Vote", icon: Vote, adminOnly: false },
  { href: "/explorer", label: "Explorer", icon: Blocks, adminOnly: true },
];

type AppRole = "ADMIN" | "VOTER";

const authPages = new Set(["/login", "/register"]);
const voterAllowedPages = new Set(["/vote"]);

function isAdminPath(pathname: string) {
  return (
    pathname === "/dashboard" ||
    pathname === "/explorer" ||
    pathname === "/elections" ||
    pathname.startsWith("/elections/")
  );
}

function isActivePath(pathname: string, href: string) {
  if (href === "/elections") {
    return pathname === "/elections" || (pathname.startsWith("/elections/") && pathname !== "/elections/new");
  }

  if (href === "/elections/new") {
    return pathname === "/elections/new";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}

export function AppShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const isAuthPage = authPages.has(pathname);
  const [email, setEmail] = useState<string | null>(null);
  const [role, setRole] = useState<AppRole | null>(null);
  const [sessionReady, setSessionReady] = useState(false);

  useEffect(() => {
    const supabase = createSupabaseBrowserClient();

    async function syncSession(accessToken: string | undefined, sessionEmail: string | undefined) {
      setStoredAccessToken(accessToken ?? null);
      setEmail(sessionEmail ?? null);

      if (!accessToken) {
        setRole(null);
        setSessionReady(true);
        return;
      }

      try {
        const synced = await syncCurrentUser();
        setRole(synced?.user.role ?? null);
      } catch {
        setRole(null);
      } finally {
        setSessionReady(true);
      }
    }

    supabase.auth.getSession().then(({ data }) => {
      setStoredAccessToken(data.session?.access_token ?? null);
      setEmail(data.session?.user.email ?? null);
      if (data.session?.access_token) {
        void syncSession(data.session.access_token, data.session.user.email);
      } else {
        setRole(null);
        setSessionReady(true);
      }
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, session) => {
      void syncSession(session?.access_token, session?.user.email);
    });

    return () => listener.subscription.unsubscribe();
  }, []);

  useEffect(() => {
    if (isAuthPage || !sessionReady) {
      return;
    }

    if (!email && isAdminPath(pathname)) {
      router.replace("/login");
      return;
    }

    if (role === "VOTER" && !voterAllowedPages.has(pathname)) {
      router.replace("/vote");
    }
  }, [email, isAuthPage, pathname, role, router, sessionReady]);

  async function handleLogout() {
    const supabase = createSupabaseBrowserClient();
    await supabase.auth.signOut();
    setStoredAccessToken(null);
    setEmail(null);
    setRole(null);
    router.push("/login");
  }

  if (isAuthPage) {
    return <main className="min-h-screen bg-slate-50">{children}</main>;
  }

  const visibleNavItems = navItems.filter((item) => role === "ADMIN" || !item.adminOnly);

  return (
    <div className="min-h-screen bg-slate-50 text-slate-950">
      <aside className="fixed inset-y-0 left-0 hidden w-64 border-r border-slate-200 bg-white lg:block">
        <div className="flex h-16 items-center gap-3 border-b border-slate-200 px-5">
          <div className="flex size-10 items-center justify-center bg-slate-950 text-white">
            <BarChart3 size={20} aria-hidden="true" />
          </div>
          <div>
            <p className="text-sm font-bold">VoteChain</p>
            <p className="text-xs text-slate-500">Secure elections</p>
          </div>
        </div>
        <nav className="space-y-1 px-3 py-4">
          {visibleNavItems.map((item) => {
            const Icon = item.icon;
            const active = isActivePath(pathname, item.href);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex h-10 items-center gap-3 px-3 text-sm font-medium transition ${
                  active ? "bg-slate-950 text-white" : "text-slate-600 hover:bg-slate-100 hover:text-slate-950"
                }`}
              >
                <Icon size={18} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
        </nav>
      </aside>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="flex min-h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
            <nav className="flex gap-2 overflow-x-auto lg:hidden">
              {visibleNavItems.map((item) => {
                const Icon = item.icon;
                const active = isActivePath(pathname, item.href);
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    className={`flex size-10 shrink-0 items-center justify-center ${
                      active ? "bg-slate-950 text-white" : "bg-slate-100 text-slate-600"
                    }`}
                    title={item.label}
                  >
                    <Icon size={18} aria-hidden="true" />
                  </Link>
                );
              })}
            </nav>
            <div className="ml-auto flex items-center gap-3">
              <span className="hidden max-w-[220px] truncate text-sm text-slate-500 sm:inline">
                {email ? `${email}${role ? ` · ${role}` : ""}` : "Not signed in"}
              </span>
              {email ? (
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex h-10 items-center gap-2 border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogOut size={16} aria-hidden="true" />
                  Logout
                </button>
              ) : (
                <Link
                  href="/login"
                  className="inline-flex h-10 items-center gap-2 border border-slate-200 bg-white px-3 text-sm font-semibold text-slate-700 hover:bg-slate-50"
                >
                  <LogIn size={16} aria-hidden="true" />
                  Sign in
                </Link>
              )}
            </div>
          </div>
        </header>
        <main className="px-4 py-6 sm:px-6 lg:px-8">{children}</main>
      </div>
    </div>
  );
}
