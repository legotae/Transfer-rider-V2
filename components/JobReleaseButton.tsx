"use client";

import { useState, useTransition } from "react";
import { Undo2, Check } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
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

  function confirmRelease(close: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await releaseJob(jobId, reason);
      if (res.error) setError(res.error);
      else close();
    });
  }

  return (
    <div className="mt-2">
      <button
        type="button"
        onClick={() => {
          setError(null);
          setOpen(true);
        }}
        className="glass glass-press flex w-full items-center justify-center gap-1.5 rounded-2xl py-2.5 text-sm font-semibold text-amber-700"
      >
        <Undo2 size={16} />
        ยกเลิกรับงาน (ให้คนอื่นรับแทน)
      </button>

      {open && (
        <BottomSheet title={`ปล่อยงาน ${jobNo} คืน ?`} onClose={() => setOpen(false)}>
          {(close) => (
            <div>
              <p className="text-center text-sm text-navy-500">
                งานจะกลับเป็น &quot;รอรับงาน&quot; และพนักงานคนอื่นกดรับแทนได้
              </p>

              <p className="mt-4 px-1 text-xs font-semibold text-navy-500">เหตุผล</p>
              <div className="ios-group mt-1.5">
                {reasons.map((r) => (
                  <button
                    key={r.value}
                    type="button"
                    onClick={() => setReason(r.value)}
                    className="ios-row plain"
                  >
                    <span className="flex-1 font-medium text-navy-900">{r.label}</span>
                    {reason === r.value && (
                      <Check size={18} className="shrink-0 text-tiffany-600" />
                    )}
                  </button>
                ))}
              </div>

              {error && (
                <p className="mt-3 rounded-xl bg-rose-100/80 px-3 py-2 text-center text-xs text-rose-600">
                  {error}
                </p>
              )}

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => confirmRelease(close)}
                  className="glass-rose ios-press w-full rounded-2xl py-3.5 font-semibold disabled:opacity-60"
                >
                  {pending ? "กำลังทำ..." : "ยืนยันปล่อยงาน"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={close}
                  className="ios-card ios-press w-full py-3.5 font-semibold text-navy-700"
                >
                  ไม่ปล่อย
                </button>
              </div>
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  );
}