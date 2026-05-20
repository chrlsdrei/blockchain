import type { ElectionStatus } from "@/lib/app-types";

const statusStyles: Record<ElectionStatus, string> = {
  DRAFT: "border-slate-200 bg-slate-50 text-slate-700",
  ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-700",
  CLOSED: "border-rose-200 bg-rose-50 text-rose-700",
};

export function StatusBadge({ status }: { status: ElectionStatus }) {
  return (
    <span className={`inline-flex h-7 items-center border px-2.5 text-xs font-semibold ${statusStyles[status]}`}>
      {status}
    </span>
  );
}
