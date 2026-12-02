import { ArrowRight, ChevronDown } from "lucide-react";
import LiveTimer from "@/components/LiveTimer";
import { StatusBadge, PriorityBadge } from "@/components/badges";
import {
  type Job,
  equipmentLabel,
  formatTime,
  statusTone,
  PROGRESS_STEPS,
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

export default function HistoryCard({
  job: j,
  events,
  delay = 0,
}: {
  job: Job;
  events: HistoryEvent[];
  delay?: number;
}) {
  const finished = j.status === "completed" || j.status === "cancelled";
  const cancelled = j.status === "cancelled";

  // เวลาที่งานจบ/ยกเลิก (หาจากประวัติสถานะ)
  const endEvent = [...events]
    .reverse()
    .find((e) => e.status === "completed" || e.status === "cancelled");
  const until = finished ? (endEvent?.changed_at ?? j.completed_at) : null;
  const showTimer = !finished || !!until;

  const stepIdx = PROGRESS_STEPS.indexOf(j.status);

  return (
    <li
      className={`enter ios-card p-4 ${cancelled ? "opacity-75" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-navy-500">
            {j.job_no}
          </p>
          <p className="mt-0.5 flex items-center gap-1.5 text-[17px] font-semibold leading-snug text-navy-900">
            <span className="truncate">
              {j.from_loc?.name ?? j.creator?.full_name ?? "-"}
            </span>
            <ArrowRight size={16} className="shrink-0 text-navy-500" />
            <span className="truncate">{j.to_loc?.name ?? "-"}</span>
          </p>
        </div>
        <PriorityBadge priority={j.priority} />
      </div>

      <p className="mt-1.5 text-xs text-navy-500">
        {equipmentLabel[j.equipment] ?? j.equipment}
        {j.patient_ref ? ` · HN ${j.patient_ref}` : ""}
        {` · สั่งเวลา ${formatTime(j.created_at)} น.`}
      </p>

      {j.assignee?.full_name && (
        <p className="mt-0.5 text-xs text-navy-500">
          พนักงานเปล: {j.assignee.full_name}
        </p>
      )}

      {j.note && (
        <p className="mt-2 rounded-xl bg-navy-900/5 px-3 py-2 text-xs text-navy-700">
          หมายเหตุ: {j.note}
        </p>
      )}

      {!cancelled && (
        <div className="mt-3 flex gap-1" aria-hidden>
          {PROGRESS_STEPS.map((s, i) => (
            <span
              key={s}
              className={`h-1.5 flex-1 rounded-full ${i <= stepIdx ? statusTone[s].dot : "bg-navy-900/10"
                }`}
            />
          ))}
        </div>
      )}

      {/* ไทม์ไลน์ (กดขยาย) */}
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
          <ol className="mt-3 space-y-3 border-l-2 border-navy-900/10 pl-4">
            {events.map((e, i) => {
              const gap =
                i > 0
                  ? new Date(e.changed_at).getTime() -
                  new Date(events[i - 1].changed_at).getTime()
                  : null;
              return (
                <li key={`${e.status}-${e.changed_at}`} className="relative">
                  <span
                    className={`absolute left-[-1.4rem] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${(statusTone[e.status] ?? statusTone.pending).dot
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

      {/* แถวล่างสุด: สถานะ (ซ้าย) / เวลารวม (ขวา) */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-navy-900/6 pt-3">
        <div className="flex flex-wrap items-center gap-1.5">
          <StatusBadge status={j.status} />
          {Number(j.last_call_no ?? 0) > 0 && (
            <span className="rounded-full bg-rose-100 px-2 py-1 text-[10px] font-semibold text-rose-600">
              ถูกเรียกซ้ำ {j.last_call_no} ครั้ง
            </span>
          )}
        </div>
        {showTimer && <LiveTimer since={j.created_at} until={until} />}
      </div>
    </li>
  );
}