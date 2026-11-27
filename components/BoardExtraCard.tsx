import LiveTimer from "@/components/LiveTimer";

export type BoardExtra = {
  id: string;
  task_no: string;
  label: string;
  porter_name: string | null;
  started_at: string;
};

export default function BoardExtraCard({ task: t }: { task: BoardExtra }) {
  return (
    <li className="relative flex overflow-hidden rounded-3xl border border-white/15 bg-white/10 backdrop-blur-md">
      <span className="w-2.5 shrink-0 animate-pulse bg-cyan-400" />

      <div className="min-w-0 flex-1 p-4 text-white">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="text-xs font-semibold tracking-wide text-white/60">
              {t.task_no}
            </p>
            <p className="mt-0.5 truncate text-2xl font-bold leading-tight">
              {t.label}
            </p>
            <p className="mt-1 text-sm text-white/70">
              พนักงานเปล: {t.porter_name ?? "-"}
            </p>
          </div>
          <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
            งานเสริม
          </span>
        </div>

        <div className="mt-3 flex items-center justify-between gap-2">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-cyan-600 px-3 py-1 text-xs font-semibold text-white">
            <span className="pulse-dot h-1.5 w-1.5 rounded-full bg-current opacity-80" />
            กำลังทำ
          </span>
          <LiveTimer since={t.started_at} size="lg" onDark />
        </div>
      </div>
    </li>
  );
}