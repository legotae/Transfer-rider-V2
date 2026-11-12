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

const getNow = () => Math.floor(Date.now() / 1000) * 1000;
const getServerNow = () => 0;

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
}: {
  since: string;
  until?: string | null; // ถ้ามีค่า = งานจบแล้ว เวลาหยุดนิ่ง
  dueAt?: string | null; // ถ้ามีค่าและเลยกำหนด ตัวเลขเป็นสีแดง
}) {
  const now = useSyncExternalStore(subscribe, getNow, getServerNow);

  const running = !until;
  const ready = !running || now > 0;
  const end = until ? Date.parse(until) : now;
  const elapsed = end - Date.parse(since);
  const late = running && !!dueAt && now > Date.parse(dueAt);

  return (
    <span
      className={`inline-flex items-center gap-1 text-xs font-semibold tabular-nums ${
        late ? "text-rose-600" : running ? "text-navy-700" : "text-navy-500"
      }`}
      title={running ? "เวลาตั้งแต่สั่งงาน (นับสด)" : "เวลารวมตั้งแต่สั่งงานจนจบ"}
    >
      <Timer
        size={14}
        className={late ? "text-rose-500" : running ? "text-tiffany-500" : "text-navy-500"}
      />
      {ready ? format(elapsed) : "--:--"}
    </span>
  );
}