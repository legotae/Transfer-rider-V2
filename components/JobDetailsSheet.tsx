"use client";

import { ArrowRight, Clock3, Megaphone, MapPin, UserRound } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import LiveTimer from "@/components/LiveTimer";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { formatDuration, bangkokDateOf } from "@/lib/dates";
import { computeCalls } from "@/lib/repeat-calls";
import {
  type Job,
  equipmentLabel,
  formatTime,
  statusTone,
} from "@/lib/jobs";

export type HistoryEvent = {
  status: string;
  changed_at: string;
  by: string | null;
};

const timelineLabel: Record<string, string> = {
  pending: "ส่งงาน",
  accepted: "รับงานแล้ว",
  heading: "ออกเดินทางไปรับผู้ป่วย",
  picked_up: "รับผู้ป่วยแล้ว",
  completed: "ส่งผู้ป่วยเสร็จ",
  cancelled: "ยกเลิกงาน",
};

function callTime(iso: string, createdIso: string) {
  if (bangkokDateOf(iso) === bangkokDateOf(createdIso)) {
    return `${formatTime(iso)} น.`;
  }
  const date = new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
  });
  return `${date} ${formatTime(iso)} น.`;
}

export default function JobDetailsSheet({
  job,
  events,
  onClose,
}: {
  job: Job;
  events: HistoryEvent[];
  onClose: () => void;
}) {
  const calls = computeCalls(job, events) ?? [];
  const hasInitialEvent = events.some((event) => event.status === "pending");
  type TimelineItem =
    | { kind: "event"; status: string; changed_at: string; by: string | null }
    | { kind: "call"; k: number; at: string };
  const timeline: TimelineItem[] = [
    ...(!hasInitialEvent
      ? [
          {
            kind: "event" as const,
            status: "pending",
            changed_at: job.created_at,
            by: null,
          },
        ]
      : []),
    ...events.map((event): TimelineItem => ({ kind: "event", ...event })),
    ...calls.map((call): TimelineItem => ({ kind: "call", ...call })),
  ].sort((a, b) => {
    const timeA = a.kind === "call" ? a.at : a.changed_at;
    const timeB = b.kind === "call" ? b.at : b.changed_at;
    return Date.parse(timeA) - Date.parse(timeB);
  });
  const finished = job.status === "completed" || job.status === "cancelled";
  const endEvent = [...events]
    .reverse()
    .find((event) => event.status === "completed" || event.status === "cancelled");
  const until = finished ? (endEvent?.changed_at ?? job.completed_at) : null;

  return (
    <BottomSheet
      title={`รายละเอียด ${job.job_no}`}
      onClose={onClose}
      dismissible
    >
      {() => (
        <div className="space-y-4 pb-1">
          <div className="rounded-3xl border border-white/75 bg-white/45 p-4 shadow-[inset_0_1px_0_rgba(255,255,255,0.8)]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-xs font-semibold tracking-wide text-navy-500">
                ใบงาน {job.job_no}
              </p>
              <PriorityBadge priority={job.priority} />
            </div>
            <div className="mt-3 flex items-center gap-2 text-lg font-bold leading-snug text-navy-900">
              <span className="min-w-0 flex-1 text-right">
                {job.from_loc?.name ?? job.creator?.full_name ?? "-"}
              </span>
              <ArrowRight size={18} className="shrink-0 text-tiffany-600" />
              <span className="min-w-0 flex-1">
                {job.to_loc?.name ?? "-"}
              </span>
            </div>
            <div className="mt-3 flex items-center justify-between gap-2 border-t border-navy-900/10 pt-3">
              <StatusBadge status={job.status} />
              {(!finished || until) && (
                <LiveTimer since={job.created_at} until={until} />
              )}
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="rounded-2xl bg-white/55 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-navy-500">
                <MapPin size={13} />
                อุปกรณ์
              </div>
              <p className="mt-1 text-sm font-semibold text-navy-900">
                {equipmentLabel[job.equipment] ?? job.equipment}
              </p>
            </div>
            <div className="rounded-2xl bg-white/55 p-3">
              <div className="flex items-center gap-1.5 text-[11px] font-medium text-navy-500">
                <Clock3 size={13} />
                เวลาสั่งงาน
              </div>
              <p className="mt-1 text-sm font-semibold text-navy-900">
                {callTime(job.created_at, job.created_at)}
              </p>
            </div>
            {job.patient_ref && (
              <div className="rounded-2xl bg-white/55 p-3">
                <p className="text-[11px] font-medium text-navy-500">HN</p>
                <p className="mt-1 text-sm font-semibold text-navy-900">
                  {job.patient_ref}
                </p>
              </div>
            )}
            {job.assignee?.full_name && (
              <div className="rounded-2xl bg-white/55 p-3">
                <div className="flex items-center gap-1.5 text-[11px] font-medium text-navy-500">
                  <UserRound size={13} />
                  พนักงานเปล
                </div>
                <p className="mt-1 text-sm font-semibold text-navy-900">
                  {job.assignee.full_name}
                </p>
              </div>
            )}
          </div>

          {job.note && (
            <div className="rounded-2xl bg-white/55 p-3">
              <p className="text-[11px] font-semibold text-navy-500">หมายเหตุ</p>
              <p className="mt-1 whitespace-pre-wrap text-sm text-navy-800">
                {job.note}
              </p>
            </div>
          )}

          <section>
            <h3 className="mb-3 text-sm font-bold text-navy-900">
              ไทม์ไลน์
              <span className="ml-1.5 text-xs font-medium text-navy-500">
                {timeline.length} รายการ
              </span>
            </h3>
            {timeline.length === 0 ? (
              <p className="rounded-2xl bg-white/45 px-3 py-4 text-center text-sm text-navy-500">
                ไม่มีบันทึกไทม์ไลน์
              </p>
            ) : (
              <ol className="ml-1 space-y-4 border-l-2 border-navy-900/10 pl-4">
                {timeline.map((item, index) => {
                  if (item.kind === "call") {
                    return (
                      <li key={`call-${item.k}`} className="relative">
                        <span className="absolute left-[-1.4rem] top-1 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
                        <p className="flex items-center gap-1.5 text-sm font-semibold text-rose-600">
                          <Megaphone size={14} />
                          เรียกซ้ำครั้งที่ {item.k}
                        </p>
                        <p className="mt-0.5 text-xs text-navy-500">
                          {callTime(item.at, job.created_at)}
                          {Date.parse(item.at) > Date.parse(job.created_at)
                            ? ` · รอมาแล้ว ${formatDuration(
                                Date.parse(item.at) - Date.parse(job.created_at)
                              )}`
                            : ""}
                        </p>
                      </li>
                    );
                  }

                  const previous = timeline[index - 1];
                  const previousAt = previous
                    ? Date.parse(previous.kind === "call" ? previous.at : previous.changed_at)
                    : null;
                  const changedAt = Date.parse(item.changed_at);
                  const gap = previousAt === null ? null : changedAt - previousAt;
                  const repeatedPending =
                    item.status === "pending" &&
                    events.some(
                      (event) =>
                        event.status === "pending" &&
                        event.changed_at === item.changed_at
                    ) &&
                    events.findIndex(
                      (event) =>
                        event.status === "pending" &&
                        event.changed_at === item.changed_at
                    ) > 0;

                  return (
                    <li
                      key={`event-${item.status}-${item.changed_at}-${index}`}
                      className="relative"
                    >
                      <span
                        className={`absolute left-[-1.4rem] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-white ${
                          (statusTone[item.status] ?? statusTone.pending).dot
                        }`}
                      />
                      <p className="text-sm font-semibold text-navy-900">
                        {repeatedPending
                          ? "ปล่อยงานคืน"
                          : (timelineLabel[item.status] ?? item.status)}
                      </p>
                      <p className="mt-0.5 text-xs text-navy-500">
                        {formatTime(item.changed_at)} น.
                        {item.by ? ` · โดย ${item.by}` : ""}
                        {gap !== null ? ` · +${formatDuration(gap)}` : ""}
                      </p>
                    </li>
                  );
                })}
              </ol>
            )}
          </section>
        </div>
      )}
    </BottomSheet>
  );
}
