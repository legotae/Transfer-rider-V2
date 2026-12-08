import { ArrowRight, ChevronDown, Megaphone } from "lucide-react";
import LiveTimer from "@/components/LiveTimer";
import RepeatBadge from "@/components/RepeatBadge";
import { StatusBadge, PriorityBadge } from "@/components/badges";
import OrderCardInteraction from "@/components/OrderCardInteraction";
import type { HistoryEvent } from "@/components/JobDetailsSheet";
import {
  type Job,
  equipmentLabel,
  formatTime,
  statusTone,
  PROGRESS_STEPS,
} from "@/lib/jobs";
import { formatDuration, bangkokDateOf } from "@/lib/dates";
import { computeCalls } from "@/lib/repeat-calls";

const timelineLabel: Record<string, string> = {
  pending: "ส่งงาน",
  accepted: "รับงาน",
  heading: "ออกเดินทางไปรับผู้ป่วย",
  picked_up: "รับผู้ป่วยแล้ว",
  completed: "ส่งผู้ป่วยเสร็จ (จบงาน)",
  cancelled: "ยกเลิกงาน",
};

const ACCEPTED_STATUSES = ["accepted", "heading", "picked_up", "completed"];
const MAX_CHIPS = 6;

// เวลาของรอบเรียกซ้ำ (ถ้าข้ามวันจากวันที่สั่งงาน แสดงวันที่ด้วย)
function callTime(iso: string, createdIso: string): string {
  if (bangkokDateOf(iso) === bangkokDateOf(createdIso)) {
    return `${formatTime(iso)} น.`;
  }
  const d = new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
  });
  return `${d} ${formatTime(iso)} น.`;
}

type TimelineItem =
  | { kind: "event"; e: HistoryEvent; i: number; t: number }
  | { kind: "call"; k: number; at: string; t: number };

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

  // ===== เรียกซ้ำ: กี่ครั้ง เวลาเท่าไหร่ =====
  const calls = computeCalls(j, events);
  const callList = calls ?? [];
  // คำนวณเวลาไม่ได้ (เช่น ไม่มีไทม์ไลน์) ใช้จำนวนที่ระบบจดไว้แทน
  const callCount = calls ? calls.length : Number(j.last_call_no ?? 0);
  const everAccepted =
    ACCEPTED_STATUSES.includes(j.status) ||
    events.some((e) => ACCEPTED_STATUSES.includes(e.status));
  const callNote =
    j.status === "pending"
      ? " (ยังรอรับ)"
      : everAccepted
        ? " ก่อนมีคนรับงาน"
        : " ก่อนยกเลิกงาน";
  const shownCalls = callList.slice(0, MAX_CHIPS);
  const moreCalls = callList.length - shownCalls.length;

  // ไทม์ไลน์ = เหตุการณ์สถานะ + รอบเรียกซ้ำ เรียงตามเวลา
  const items: TimelineItem[] = [
    ...events.map(
      (e, i): TimelineItem => ({
        kind: "event",
        e,
        i,
        t: Date.parse(e.changed_at),
      })
    ),
    ...callList.map(
      (c): TimelineItem => ({
        kind: "call",
        k: c.k,
        at: c.at,
        t: Date.parse(c.at),
      })
    ),
  ].sort((a, b) => a.t - b.t || (a.kind === b.kind ? 0 : a.kind === "event" ? -1 : 1));

  return (
    <OrderCardInteraction
      job={j}
      events={events}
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
              className={`h-1.5 flex-1 rounded-full ${
                i <= stepIdx ? statusTone[s].dot : "bg-navy-900/10"
              }`}
            />
          ))}
        </div>
      )}

      {/* สรุปการเรียกซ้ำ: กี่ครั้ง เวลาเท่าไหร่ */}
      {callCount > 0 && (
        <div className="mt-3 rounded-2xl bg-rose-50 px-3 py-2.5">
          <p className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
            <Megaphone size={14} className="shrink-0" />
            เรียกซ้ำ {callCount} ครั้ง{callNote}
          </p>

          {shownCalls.length > 0 && (
            <ul className="mt-2 flex flex-wrap gap-1.5">
              {shownCalls.map((c) => (
                <li
                  key={c.k}
                  className="rounded-full bg-white px-2.5 py-1 text-[11px] font-medium text-rose-700 shadow-sm"
                >
                  ครั้งที่ {c.k} · {callTime(c.at, j.created_at)}
                </li>
              ))}
              {moreCalls > 0 && (
                <li className="rounded-full bg-white/70 px-2.5 py-1 text-[11px] font-medium text-rose-600">
                  อีก {moreCalls} ครั้ง (ดูในไทม์ไลน์)
                </li>
              )}
            </ul>
          )}
        </div>
      )}

      {/* ไทม์ไลน์ (กดขยาย) */}
      <details className="group mt-3">
        <summary className="flex cursor-pointer list-none items-center gap-1 text-xs font-semibold text-tiffany-600 [&::-webkit-details-marker]:hidden">
          ไทม์ไลน์ ({items.length})
          <ChevronDown
            size={14}
            className="transition-transform duration-300 group-open:rotate-180"
          />
        </summary>

        {items.length === 0 ? (
          <p className="mt-2 text-xs text-navy-500">ไม่มีบันทึกไทม์ไลน์</p>
        ) : (
          <ol className="mt-3 space-y-3 border-l-2 border-navy-900/10 pl-4">
            {items.map((item) => {
              if (item.kind === "call") {
                const waited = item.t - Date.parse(j.created_at);
                return (
                  <li key={`call-${item.k}`} className="relative">
                    <span className="absolute left-[-1.4rem] top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                    <p className="flex items-center gap-1 text-xs font-semibold text-rose-600">
                      <Megaphone size={12} />
                      เรียกซ้ำครั้งที่ {item.k}
                    </p>
                    <p className="text-[11px] text-navy-500">
                      {callTime(item.at, j.created_at)}
                      {waited > 0 ? ` · รอมาแล้ว ${formatDuration(waited)}` : ""}
                    </p>
                  </li>
                );
              }

              const { e, i } = item;
              const gap =
                i > 0
                  ? new Date(e.changed_at).getTime() -
                    new Date(events[i - 1].changed_at).getTime()
                  : null;
              return (
                <li key={`${e.status}-${e.changed_at}`} className="relative">
                  <span
                    className={`absolute left-[-1.4rem] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                      (statusTone[e.status] ?? statusTone.pending).dot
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
          {j.status === "pending" && (
            <RepeatBadge dueAt={j.due_at} everyMin={j.repeat_every_min} />
          )}
        </div>
        {showTimer && <LiveTimer since={j.created_at} until={until} />}
      </div>
    </OrderCardInteraction>
  );
}