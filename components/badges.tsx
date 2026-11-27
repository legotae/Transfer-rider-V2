import {
  statusLabel,
  statusTone,
  priorityLabel,
  priorityStyle,
} from "@/lib/jobs";

export function StatusBadge({
  status,
  overdue = false,
}: {
  status: string;
  overdue?: boolean;
}) {
  const tone = statusTone[status] ?? statusTone.pending;

  return (
    <span className="inline-flex items-center gap-1.5">
      <span
        className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${tone.chip}`}
      >
        <span
          className={`h-1.5 w-1.5 rounded-full bg-current opacity-80 ${
            status === "pending" ? "pulse-dot" : ""
          }`}
        />
        {statusLabel[status] ?? status}
      </span>
      {overdue && (
        <span className="rounded-full bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-600">
          เกินเวลา
        </span>
      )}
    </span>
  );
}

export function PriorityBadge({ priority }: { priority: string }) {
  return (
    <span
      className={`shrink-0 rounded-full px-2.5 py-1 text-[11px] font-semibold ${
        priorityStyle[priority] ?? priorityStyle.general
      }`}
    >
      {priorityLabel[priority] ?? priority}
    </span>
  );
}