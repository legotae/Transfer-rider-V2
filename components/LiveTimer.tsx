"use client";

import { useEffect } from "react";
import { Timer } from "lucide-react";
import {
  syncServerOffsetToTimestamp,
  useNow,
} from "@/components/live-clock";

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
  const startedAt = Date.parse(since);

  useEffect(() => {
    if (running) syncServerOffsetToTimestamp(startedAt);
  }, [now, running, startedAt]);

  const ready = !running || now > 0;
  const end = until ? Date.parse(until) : now;
  const elapsed = end - startedAt;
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