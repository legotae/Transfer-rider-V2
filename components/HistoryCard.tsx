import { ChevronDown } from "lucide-react";
import {
  type Job,
  statusLabel,
  priorityLabel,
  priorityStyle,
  equipmentLabel,
  formatTime,
} from "@/lib/jobs";
import { formatDuration } from "@/lib/dates";

export type HistoryEvent = {
  status: string;
  changed_at: string;
  by: string | null;
};

const timelineLabel: Record<string, string> = {
  pending: "ส่งงาน",
  accepted: "รับงาน",
  heading: "ออกเดินทางไปรับผู้ป่วย",
  picked_up: "รับผู้ป่วยแล้ว",
  completed: "ส่งผู้ป่วยเสร็จ (จบงาน)",
  cancelled: "ยกเลิกงาน",
};

const dotClass: Record<string, string> = {
  pending: "bg-amber-400",
  accepted: "bg-navy-500",
  heading: "bg-navy-500",
  picked_up: "bg-navy-700",
  completed: "bg-tiffany-500",
  cancelled: "bg-slate-400",
};

function chipClass(status: string) {
  if (status === "completed") return "bg-tiffany-500/90 text-white";
  if (status === "cancelled") return "bg-navy-100/90 text-navy-500";
  return "bg-white/70 text-tiffany-600";
}

export default function HistoryCard({
  job: j,
  events,
  delay = 0,
}: {
  job: Job;
  events: HistoryEvent[];
  delay?: number;
}) {
  const done = events.find((e) => e.status === "completed");
  const total = done
    ? new Date(done.changed_at).getTime() - new Date(j.created_at).getTime()
    : null;

  return (
    <li
      className={`enter glass rounded-3xl p-4 ${j.status === "cancelled" ? "opacity-75" : ""
        }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{j.job_no}</span>
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${priorityStyle[j.priority] ?? priorityStyle.general
              }`}
          >
            {priorityLabel[j.priority] ?? j.priority}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${chipClass(j.status)}`}
          >
            {statusLabel[j.status] ?? j.status}
          </span>
        </div>
      </div>

      <p className="mt-2 text-sm text-navy-700">
        {j.from_loc?.name ?? j.creator?.full_name ?? "-"} → {j.to_loc?.name ?? "-"}
      </p>

      <p className="mt-1 text-xs text-navy-500">
        {equipmentLabel[j.equipment] ?? j.equipment}
        {j.patient_ref ? ` · HN ${j.patient_ref}` : ""}
        {` · ส่งเวลา ${formatTime(j.created_at)} น.`}
      </p>

      {j.assignee?.full_name && (
        <p className="mt-1 text-xs text-navy-500">
          พนักงานเปล: {j.assignee.full_name}
        </p>
      )}

      {j.note && (
        <p className="mt-2 text-xs text-navy-500">หมายเหตุ: {j.note}</p>
      )}

      {total !== null && (
        <p className="mt-2 inline-block rounded-full bg-tiffany-100/80 px-3 py-1 text-xs font-semibold text-tiffany-600">
          ใช้เวลารวม {formatDuration(total)}
        </p>
      )}

      <details className="group mt-3">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-tiffany-600 [&::-webkit-details-marker]:hidden">
          ไทม์ไลน์ ({events.length})
          <ChevronDown
            size={14}
            className="transition-transform duration-300 group-open:rotate-180"
          />
        </summary>

        {events.length === 0 ? (
          <p className="mt-2 text-xs text-navy-500">ไม่มีบันทึกไทม์ไลน์</p>
        ) : (
          <ol className="mt-3 space-y-3 border-l-2 border-white/80 pl-4">
            {events.map((e, i) => {
              const gap =
                i > 0
                  ? new Date(e.changed_at).getTime() -
                  new Date(events[i - 1].changed_at).getTime()
                  : null;
              return (
                <li key={`${e.status}-${e.changed_at}`} className="relative">
                  <span
                    className={`absolute -left-[1.4rem] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white/90 ${dotClass[e.status] ?? "bg-navy-500"
                      }`}
                  />
                  <p className="text-xs font-semibold text-navy-900">
                    {e.status === "pending" && i > 0
                      ? "ปล่อยงานคืน (พนักงานยกเลิกรับงาน)"
                      : (timelineLabel[e.status] ?? e.status)}
                  </p>
                  <p className="text-[11px] text-navy-500">
                    {formatTime(e.changed_at)} น.
                    {e.by ? ` · โดย ${e.by}` : ""}
                    {gap !== null ? ` · +${formatDuration(gap)}` : ""}
                  </p>
                </li>
              );
            })}
          </ol>
        )}
      </details>
    </li>
  );
}