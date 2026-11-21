"use client";

import { useSyncExternalStore } from "react";
import { Timer } from "lucide-react";

const listeners = new Set<() => void>();
let ticker: ReturnType<typeof setInterval> | null = null;

function subscribe(cb: () => void) {
  listeners.add(cb);
  if (!ticker) {
    ticker = setInterval(() => listeners.forEach((l) => l()), 1000);
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && ticker) {
      clearInterval(ticker);
      ticker = null;
    }
  };
}

let serverOffset = 0;

export function setServerOffset(ms: number) {
  serverOffset = ms;
  listeners.forEach((listener) => listener());
}

const getNow = () =>
  Math.floor((Date.now() + serverOffset) / 1000) * 1000;
const getServerNow = () => 0;

// เวลาปัจจุบัน (มิลลิวินาที) อัปเดตทุกวินาที ค่า 0 = ยังไม่พร้อม (ตอนเรนเดอร์ฝั่งเซิร์ฟเวอร์)
export function useNow(): number {
  return useSyncExternalStore(subscribe, getNow, getServerNow);
}

function format(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000));
  const h = Math.floor(total / 3600);
  const m = Math.floor((total % 3600) / 60);
  const s = total % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export default function LiveTimer({
  since,
  until = null,
  dueAt = null,
  size = "sm",
  onDark = false,
}: {
  since: string;
  until?: string | null; // ถ้ามีค่า = งานจบแล้ว เวลาหยุดนิ่ง
  dueAt?: string | null; // ถ้ามีค่าและเลยกำหนด ตัวเลขเป็นสีแดง
  size?: "sm" | "lg";
  onDark?: boolean; // ใช้บนพื้นเข้ม (จอประกาศ)
}) {
  const now = useNow();

  const running = !until;
  const ready = !running || now > 0;
  const end = until ? Date.parse(until) : now;
  const elapsed = end - Date.parse(since);
  const late = running && !!dueAt && now > Date.parse(dueAt);

  const color = late
    ? onDark
      ? "text-rose-300"
      : "text-rose-600"
    : running
      ? onDark
        ? "text-white"
        : "text-navy-700"
      : onDark
        ? "text-white/70"
        : "text-navy-500";

  const iconColor = late
    ? onDark
      ? "text-rose-300"
      : "text-rose-500"
    : running
      ? "text-tiffany-500"
      : onDark
        ? "text-white/60"
        : "text-navy-500";

  return (
    <span
      className={`inline-flex items-center gap-1 tabular-nums ${
        size === "lg" ? "text-3xl font-bold" : "text-xs font-semibold"
      } ${color}`}
      title={running ? "เวลาตั้งแต่สั่งงาน (นับสด)" : "เวลารวมตั้งแต่สั่งงานจนจบ"}
    >
      <Timer size={size === "lg" ? 26 : 14} className={iconColor} />
      {ready ? format(elapsed) : "--:--"}
    </span>
  );
}