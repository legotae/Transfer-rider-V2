"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { Check, Pencil, Trash2 } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import { formatTime } from "@/lib/jobs";
import { formatDuration } from "@/lib/dates";
import { deleteExtraAdmin } from "./actions";

export type ExtraAdminRow = {
  id: string;
  task_no: string;
  label: string;
  category: "instant" | "timed";
  patient_ref: string | null;
  porter: string | null;
  started_at: string;
  ended_at: string | null;
  status: "running" | "done";
};

const CONFIRM_WORD = "ลบ";
const CONFIRM_OVER = 20;

function dateLabel(iso: string) {
  return new Date(iso).toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    day: "numeric",
    month: "short",
    year: "2-digit",
  });
}

export default function ExtraAdminList({
  rows,
  allIds,
  total,
}: {
  rows: ExtraAdminRow[];
  allIds: string[];
  total: number;
}) {
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [confirming, setConfirming] = useState(false);
  const [typed, setTyped] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const count = selected.size;
  const needTyping = count > CONFIRM_OVER;
  const typingOk = !needTyping || typed.trim() === CONFIRM_WORD;

  function toggle(id: string) {
    setNotice(null);
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function doDelete(close: () => void) {
    setError(null);
    startTransition(async () => {
      const res = await deleteExtraAdmin([...selected]);
      if (res.error) {
        setError(res.error);
        return;
      }
      setNotice(`ลบแล้ว ${res.deleted ?? 0} รายการ`);
      setSelected(new Set());
      close();
    });
  }

  const matchCount = Math.min(total, allIds.length);

  return (
    <div>
      {notice && (
        <p className="enter mb-3 rounded-2xl bg-tiffany-100/80 px-4 py-3 text-sm font-medium text-tiffany-600">
          {notice}
        </p>
      )}

      {rows.length > 0 && (
        <div className="mb-3 flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => {
              setNotice(null);
              setSelected(new Set(rows.map((r) => r.id)));
            }}
            className="ios-card ios-press rounded-full px-3.5 py-1.5 text-xs font-semibold text-navy-700"
          >
            เลือกทั้งหน้า ({rows.length})
          </button>
          {allIds.length > rows.length && (
            <button
              type="button"
              onClick={() => {
                setNotice(null);
                setSelected(new Set(allIds));
              }}
              className="ios-card ios-press rounded-full px-3.5 py-1.5 text-xs font-semibold text-navy-700"
            >
              เลือกทั้งหมด ({matchCount})
            </button>
          )}
          {count > 0 && (
            <button
              type="button"
              onClick={() => setSelected(new Set())}
              className="ios-press rounded-full px-3.5 py-1.5 text-xs font-semibold text-rose-600"
            >
              ล้างที่เลือก
            </button>
          )}
        </div>
      )}

      <ul className="space-y-3">
        {rows.map((r, i) => {
          const checked = selected.has(r.id);
          const timed = r.category === "timed";
          const duration =
            timed && r.ended_at
              ? formatDuration(Date.parse(r.ended_at) - Date.parse(r.started_at))
              : null;

          return (
            <li
              key={r.id}
              className={`enter ios-card flex items-start gap-3 p-4 transition-shadow duration-300 ${
                checked ? "ring-2 ring-sky-400/70" : ""
              }`}
              style={{ animationDelay: `${Math.min(i, 12) * 40}ms` }}
            >
              <button
                type="button"
                role="checkbox"
                aria-checked={checked}
                aria-label={`เลือก ${r.task_no}`}
                onClick={() => toggle(r.id)}
                className={`ios-press mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border-2 transition-colors duration-300 ${
                  checked
                    ? "border-sky-500 bg-sky-500 text-white"
                    : "border-navy-500/30 bg-white"
                }`}
              >
                {checked && <Check size={16} strokeWidth={3} />}
              </button>

              <div className="min-w-0 flex-1">
                <p className="text-[11px] font-semibold tracking-wide text-navy-500">
                  {r.task_no}
                </p>
                <p className="mt-0.5 text-[15px] font-semibold text-navy-900">
                  {r.label}
                </p>
                <p className="mt-1 text-xs text-navy-500">
                  {r.patient_ref ? `HN ${r.patient_ref} · ` : ""}
                  {dateLabel(r.started_at)} {formatTime(r.started_at)} น.
                  {timed && r.ended_at ? ` – ${formatTime(r.ended_at)} น.` : ""}
                  {duration ? ` · ใช้เวลา ${duration}` : ""}
                </p>
                <p className="text-xs text-navy-500">
                  พนักงานเปล: {r.porter ?? "-"}
                </p>

                <div className="mt-3 flex items-center justify-between gap-2">
                  <span
                    className={`rounded-full px-3 py-1 text-xs font-semibold ${
                      r.status === "running"
                        ? "bg-cyan-600 text-white"
                        : "bg-navy-900 text-white"
                    }`}
                  >
                    {r.status === "running"
                      ? "กำลังทำ"
                      : timed
                        ? "จบงานแล้ว"
                        : "บันทึกแล้ว"}
                  </span>
                  <Link
                    href={`/admin/extra/${r.id}/edit`}
                    className="ios-press flex items-center gap-1.5 rounded-xl bg-navy-900/5 px-3 py-1.5 text-xs font-semibold text-navy-700"
                  >
                    <Pencil size={13} />
                    แก้ไข
                  </Link>
                </div>
              </div>
            </li>
          );
        })}
      </ul>

      {count > 0 && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 px-4">
          <div className="enter pointer-events-auto mx-auto flex max-w-2xl items-center justify-between gap-3 rounded-2xl border border-white/80 bg-white/90 p-3 shadow-xl shadow-navy-900/15 backdrop-blur-xl">
            <p className="text-sm font-semibold text-navy-900">
              เลือกแล้ว {count} รายการ
            </p>
            <button
              type="button"
              onClick={() => {
                setError(null);
                setTyped("");
                setConfirming(true);
              }}
              className="glass-rose ios-press flex items-center gap-1.5 rounded-xl px-4 py-2 text-sm font-semibold"
            >
              <Trash2 size={16} />
              ลบ
            </button>
          </div>
        </div>
      )}

      {confirming && (
        <BottomSheet
          title={`ลบงานเสริม ${count} รายการ ?`}
          onClose={() => setConfirming(false)}
        >
          {(close) => (
            <div>
              <div className="mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Trash2 size={28} />
              </div>

              <p className="mt-3 text-center text-sm text-navy-500">
                รายการจะหายจากประวัติ แดชบอร์ด และไฟล์ส่งออก (ระบบเก็บค่าเดิมไว้ในบันทึกตรวจสอบ)
              </p>

              {needTyping && (
                <div className="mt-4">
                  <label
                    htmlFor="confirm-word"
                    className="mb-1.5 block px-1 text-xs font-semibold text-navy-500"
                  >
                    ลบหลายรายการ พิมพ์คำว่า &quot;{CONFIRM_WORD}&quot; เพื่อยืนยัน
                  </label>
                  <input
                    id="confirm-word"
                    value={typed}
                    onChange={(e) => setTyped(e.target.value)}
                    autoComplete="off"
                    className="glass-input w-full rounded-2xl px-4 py-3 text-center text-lg font-semibold"
                  />
                </div>
              )}

              {error && (
                <p className="mt-3 rounded-xl bg-rose-100/80 px-3 py-2 text-center text-xs text-rose-600">
                  {error}
                </p>
              )}

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled={pending || !typingOk}
                  onClick={() => doDelete(close)}
                  className="glass-rose ios-press w-full rounded-2xl py-3.5 font-semibold disabled:opacity-50"
                >
                  {pending ? "กำลังลบ..." : `ยืนยันลบ ${count} รายการ`}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={close}
                  className="ios-card ios-press w-full py-3.5 font-semibold text-navy-700"
                >
                  ไม่ลบ
                </button>
              </div>
            </div>
          )}
        </BottomSheet>
      )}
    </div>
  );
}