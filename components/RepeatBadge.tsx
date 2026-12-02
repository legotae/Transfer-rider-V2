"use client";

import { Megaphone } from "lucide-react";
import { useNow } from "@/components/live-clock";

// ครั้งที่เรียกซ้ำ ณ เวลา now
// 0 = ยังไม่เกินเวลา / 1 = ทันทีที่เกินเวลา / 2, 3, ... = ทุก everyMin นาทีหลังจากนั้น
export function callNumber(now: number, dueAt: string, everyMin: number): number {
  const diff = now - Date.parse(dueAt);
  if (!Number.isFinite(diff) || diff < 0 || everyMin <= 0) return 0;
  return Math.floor(diff / (everyMin * 60000)) + 1;
}

function mmss(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
}

export default function RepeatBadge({
  dueAt,
  everyMin,
  onDark = false,
}: {
  dueAt: string | null;
  everyMin: number | null;
  onDark?: boolean;
}) {
  const now = useNow();
  if (!dueAt || !everyMin || now === 0) return null;

  const n = callNumber(now, dueAt, everyMin);
  if (n === 0) return null;

  const nextMs = Date.parse(dueAt) + n * everyMin * 60000 - now;

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[10px] font-semibold text-white ${
        onDark ? "bg-rose-400/90" : "bg-rose-500"
      }`}
      title="ออร์เดอร์นี้เกินเวลาและยังไม่มีคนรับ"
    >
      <Megaphone size={12} />
      เรียกซ้ำครั้งที่ {n}
      <span className="font-normal opacity-80">· ถัดไป {mmss(nextMs)}</span>
    </span>
  );
}