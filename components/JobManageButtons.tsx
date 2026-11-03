"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Pencil, Ban, Trash2 } from "lucide-react";
import { cancelJob, deleteJob } from "@/app/job-actions";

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
  const [confirming, setConfirming] = useState<"cancel" | "delete" | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function run(kind: "cancel" | "delete") {
    setError(null);
    startTransition(async () => {
      const res =
        kind === "cancel" ? await cancelJob(jobId) : await deleteJob(jobId);
      if (res.error) setError(res.error);
      setConfirming(null);
    });
  }

  // ขั้นยืนยันก่อนทำจริง
  if (confirming) {
    const isDelete = confirming === "delete";
    return (
      <div className="mt-3 rounded-2xl border border-rose-200/80 bg-rose-50/80 p-3">
        <p className="text-sm font-medium text-rose-700">
          {isDelete ? `ลบใบงาน ${jobNo} ?` : `ยกเลิกใบงาน ${jobNo} ?`}
        </p>
        <p className="mt-0.5 text-xs text-rose-600/80">
          {isDelete
            ? "ใบงานจะถูกซ่อนจากรายการ (ระบบเก็บประวัติไว้ให้แอดมินตรวจสอบ)"
            : "พนักงานเปลที่รับงานนี้อยู่จะเห็นว่างานถูกยกเลิก"}
        </p>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={pending}
            onClick={() => setConfirming(null)}
            className="glass glass-press rounded-xl py-2 text-sm font-semibold text-navy-700 disabled:opacity-60"
          >
            ไม่ทำ
          </button>
          <button
            type="button"
            disabled={pending}
            onClick={() => run(confirming)}
            className="glass-rose glass-press rounded-xl py-2 text-sm font-semibold disabled:opacity-60"
          >
            {pending ? "กำลังทำ..." : isDelete ? "ยืนยันลบ" : "ยืนยันยกเลิก"}
          </button>
        </div>
      </div>
    );
  }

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
            onClick={() => setConfirming("cancel")}
            className="glass glass-press flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-amber-700"
          >
            <Ban size={14} />
            ยกเลิกงาน
          </button>
        )}
        {canDelete && (
          <button
            type="button"
            onClick={() => setConfirming("delete")}
            className="glass glass-press flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600"
          >
            <Trash2 size={14} />
            ลบ
          </button>
        )}
      </div>

      {error && (
        <p className="mt-2 rounded-xl bg-rose-100/80 px-3 py-2 text-xs text-rose-600">
          {error}
        </p>
      )}
    </div>
  );
}