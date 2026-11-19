"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Pencil, Ban, Trash2, type LucideIcon } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import { cancelJob, deleteJob } from "@/app/job-actions";

type Kind = "cancel" | "delete";

const COPY: Record<
  Kind,
  {
    title: (jobNo: string) => string;
    body: string;
    confirm: string;
    keep: string;
    Icon: LucideIcon;
  }
> = {
  cancel: {
    title: (no) => `ยกเลิกใบงาน ${no} ?`,
    body: "พนักงานเปลที่รับงานนี้อยู่จะเห็นว่างานถูกยกเลิก และย้อนกลับไม่ได้",
    confirm: "ยืนยันยกเลิกงาน",
    keep: "ไม่ยกเลิก",
    Icon: Ban,
  },
  delete: {
    title: (no) => `ลบใบงาน ${no} ?`,
    body: "ใบงานจะถูกซ่อนจากรายการ (ระบบเก็บประวัติไว้ให้แอดมินตรวจสอบ)",
    confirm: "ยืนยันลบ",
    keep: "ไม่ลบ",
    Icon: Trash2,
  },
};

export default function JobManageButtons({
  jobId,
  jobNo,
  canEdit,
  canCancel,
  canDelete,
}: {
  jobId: string;
  jobNo: string;
  canEdit: boolean;
  canCancel: boolean;
  canDelete: boolean;
}) {
  const [sheet, setSheet] = useState<Kind | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(kind: Kind, close: () => void) {
    setError(null);
    startTransition(async () => {
      const res = kind === "cancel" ? await cancelJob(jobId) : await deleteJob(jobId);
      if (res.error) setError(res.error);
      else close();
    });
  }

  function openSheet(kind: Kind) {
    setError(null);
    setSheet(kind);
  }

  const c = sheet ? COPY[sheet] : null;

  return (
    <div className="mt-3">
      <div className="flex flex-wrap gap-2">
        {canEdit && (
          <Link
            href={`/job/${jobId}/edit`}
            className="glass glass-press flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-navy-700"
          >
            <Pencil size={14} />
            แก้ไข
          </Link>
        )}
        {canCancel && (
          <button
            type="button"
            onClick={() => openSheet("cancel")}
            className="glass glass-press flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-amber-700"
          >
            <Ban size={14} />
            ยกเลิกงาน
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={() => openSheet("delete")}
            className="glass glass-press flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600"
          >
            <Trash2 size={14} />
            ลบ
          </button>
        )}
      </div>

      {sheet && c && (
        <BottomSheet title={c.title(jobNo)} onClose={() => setSheet(null)}>
          {(close) => (
            <div>
              <div className="mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <c.Icon size={28} />
              </div>

              <p className="mt-3 text-center text-sm text-navy-500">{c.body}</p>

              {error && (
                <p className="mt-3 rounded-xl bg-rose-100/80 px-3 py-2 text-center text-xs text-rose-600">
                  {error}
                </p>
              )}

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(sheet, close)}
                  className="glass-rose ios-press w-full rounded-2xl py-3.5 font-semibold disabled:opacity-60"
                >
                  {pending ? "กำลังทำ..." : c.confirm}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={close}
                  className="ios-card ios-press w-full py-3.5 font-semibold text-navy-700"
                >
                  {c.keep}
                </button>
              </div>
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  );
}