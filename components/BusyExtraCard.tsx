import LiveTimer from "@/components/LiveTimer";
import type { BoardExtra } from "@/components/BoardExtraCard";

export default function BusyExtraCard({
  task: t,
  delay = 0,
}: {
  task: BoardExtra;
  delay?: number;
}) {
  return (
    <li
      className="enter ios-card flex items-center gap-3 p-3.5"
      style={{ animationDelay: `${delay}ms` }}
    >
      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-cyan-100">
        <span className="pulse-dot h-2.5 w-2.5 rounded-full bg-cyan-600" />
      </span>

      <div className="min-w-0 flex-1">
        <p className="truncate text-[15px] font-semibold text-navy-900">
          {t.porter_name ?? "พนักงานเปล"} ติดงานเสริม
        </p>
        <p className="truncate text-xs text-navy-500">{t.label}</p>
      </div>

      <LiveTimer since={t.started_at} />
    </li>
  );
}