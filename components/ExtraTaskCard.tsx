"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Ban } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import LiveTimer from "@/components/LiveTimer";
import { finishExtraTask, discardExtraTask } from "@/app/extra/actions";
import { extraLabel, type ExtraTask } from "@/lib/extra";
import { formatTime } from "@/lib/jobs";

export default function ExtraTaskCard({
  task: t,
  canAct = false,
  showPorter = false,
  delay = 0,
}: {
  task: ExtraTask;
  canAct?: boolean; // แสดงปุ่มจบงาน/ยกเลิก (เฉพาะรายการที่กำลังทำของตัวเอง)
  showPorter?: boolean;
  delay?: number;
}) {
  const [sheet, setSheet] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const running = t.status === "running";
  const timed = t.category === "timed";

  function finish() {
    setError(null);
    startTransition(async () => {
      const res = await finishExtraTask(t.id);
      if (res.error) setError(res.error);
    });
  }

  function discard(close: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await discardExtraTask(t.id);
      if (res.error) setError(res.error);
      else close();
    });
  }

  return (
    <li
      className="enter ios-card p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-navy-500">
            {t.task_no}
          </p>
          <p className="mt-0.5 truncate text-[17px] font-semibold leading-snug text-navy-900">
            {extraLabel[t.task_type] ?? t.task_type}
          </p>
        </div>
        <span className="shrink-0 rounded-full bg-sky-100 px-2.5 py-1 text-[11px] font-semibold text-sky-700">
          งานเสริม
        </span>
      </div>

      <p className="mt-1.5 text-xs text-navy-500">
        {t.patient_ref ? `HN ${t.patient_ref} · ` : ""}
        {timed ? "เริ่ม" : "บันทึกเมื่อ"} {formatTime(t.started_at)} น.
        {t.ended_at && timed ? ` · จบ ${formatTime(t.ended_at)} น.` : ""}
      </p>
      {showPorter && t.porter?.full_name && (
        <p className="mt-0.5 text-xs text-navy-500">
          พนักงานเปล: {t.porter.full_name}
        </p>
      )}

      {running && canAct && (
        <div className="mt-3">
          <button
            type="button"
            disabled={pending}
            onClick={finish}
            className="tint-ios-blue ios-press flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold disabled:opacity-60"
          >
            <CheckCircle2 size={20} />
            {pending ? "กำลังบันทึก..." : "จบงาน"}
          </button>

          <button
            type="button"
            onClick={() => {
              setError(null);
              setSheet(true);
            }}
            className="ios-press mt-2 flex w-full items-center justify-center gap-1.5 py-1.5 text-xs font-semibold text-rose-600"
          >
            <Ban size={14} />
            ยกเลิกรายการ (กดเริ่มผิด)
          </button>

          {error && !sheet && (
            <p className="mt-2 rounded-xl bg-rose-100/80 px-3 py-2 text-center text-xs text-rose-600">
              {error}
            </p>
          )}
        </div>
      )}

      {/* แถวล่างสุด: สถานะ (ซ้าย) / เวลา (ขวา) */}
      <div className="mt-3 flex items-center justify-between gap-2 border-t border-navy-900/6 pt-3">
        <span
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${
            running ? "bg-cyan-600 text-white" : "bg-navy-900 text-white"
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full bg-current opacity-80 ${
              running ? "pulse-dot" : ""
            }`}
          />
          {running ? "กำลังทำ" : timed ? "จบงานแล้ว" : "บันทึกแล้ว"}
        </span>

        {timed ? (
          <LiveTimer since={t.started_at} until={t.ended_at} />
        ) : (
          <span className="text-xs font-semibold text-navy-500">
            {formatTime(t.started_at)} น.
          </span>
        )}
      </div>

      {sheet && (
        <BottomSheet
          title={`ยกเลิกรายการ ${t.task_no} ?`}
          onClose={() => setSheet(false)}
        >
          {(close) => (
            <div>
              <div className="mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Ban size={28} />
              </div>

              <p className="mt-3 text-center text-sm text-navy-500">
                รายการนี้จะถูกลบออก เหมาะกับกรณีกดเริ่มงานผิด
                (ถ้างานเกิดขึ้นจริงแล้ว ให้กด &quot;จบงาน&quot; แทน)
              </p>

              {error && (
                <p className="mt-3 rounded-xl bg-rose-100/80 px-3 py-2 text-center text-xs text-rose-600">
                  {error}
                </p>
              )}

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => discard(close)}
                  className="glass-rose ios-press w-full rounded-2xl py-3.5 font-semibold disabled:opacity-60"
                >
                  {pending ? "กำลังทำ..." : "ยืนยันยกเลิกรายการ"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={close}
                  className="ios-card ios-press w-full py-3.5 font-semibold text-navy-700"
                >
                  ไม่ยกเลิก
                </button>
              </div>
            </div>
          )}
        </BottomSheet>
      )}
    </li>
  );
}