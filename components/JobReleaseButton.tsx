"use client";

import { useState, useTransition } from "react";
import { Undo2 } from "lucide-react";
import { releaseJob } from "@/app/job-actions";

const reasons = [
  { value: "busy", label: "ติดงานอื่น" },
  { value: "unavailable", label: "ไม่พร้อมปฏิบัติงาน" },
  { value: "other", label: "อื่นๆ" },
];

export default function JobReleaseButton({
  jobId,
  jobNo,
}: {
  jobId: string;
  jobNo: string;
}) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("busy");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function confirmRelease() {
    setError(null);
    startTransition(async () => {
      const res = await releaseJob(jobId, reason);
      if (res.error) setError(res.error);
      else setOpen(false);
    });
  }

  return (
    <div className="mt-2">
      {!open ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="glass glass-press flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-semibold text-amber-700"
        >
          <Undo2 size={16} />
          ยกเลิกรับงาน (ให้คนอื่นรับแทน)
        </button>
      ) : (
        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/85 p-3">
          <p className="text-sm font-medium text-amber-800">
            ปล่อยงาน {jobNo} คืน ?
          </p>
          <p className="mt-0.5 text-xs text-amber-700/80">
            งานจะกลับเป็น &quot;รอรับงาน&quot; และพนักงานคนอื่นกดรับแทนได้
          </p>

          <div className="mt-2 flex flex-wrap gap-1.5">
            {reasons.map((r) => (
              <button
                key={r.value}
                type="button"
                aria-pressed={reason === r.value}
                onClick={() => setReason(r.value)}
                className={`chip-choice rounded-full px-3 py-1.5 text-xs font-semibold ${
                  reason === r.value
                    ? "bg-amber-400 text-amber-950"
                    : "bg-white/70 text-navy-700"
                }`}
              >
                {r.label}
              </button>
            ))}
          </div>

          <div className="mt-3 grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={pending}
              onClick={() => setOpen(false)}
              className="glass glass-press rounded-xl py-2 text-sm font-semibold text-navy-700 disabled:opacity-60"
            >
              ไม่ปล่อย
            </button>
            <button
              type="button"
              disabled={pending}
              onClick={confirmRelease}
              className="glass-rose glass-press rounded-xl py-2 text-sm font-semibold disabled:opacity-60"
            >
              {pending ? "กำลังทำ..." : "ยืนยันปล่อยงาน"}
            </button>
          </div>
        </div>
      )}

      {error && (
        <p className="mt-2 rounded-xl bg-rose-100/80 px-3 py-2 text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}