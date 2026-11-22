"use client";

import { useNow } from "@/components/live-clock";

export default function BoardClock() {
  const now = useNow();

  if (!now) {
    return <p className="text-5xl font-bold tabular-nums">--:--:--</p>;
  }

  const d = new Date(now);
  const time = d.toLocaleTimeString("th-TH", {
    timeZone: "Asia/Bangkok",
    hour12: false,
  });
  const date = d.toLocaleDateString("th-TH", {
    timeZone: "Asia/Bangkok",
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
  });

  return (
    <div className="text-right">
      <p className="text-5xl font-bold tabular-nums leading-none">{time}</p>
      <p className="mt-1 text-sm text-white/70">{date}</p>
    </div>
  );
}