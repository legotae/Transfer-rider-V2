import Link from "next/link";
import HomeSoundButton from "@/components/HomeSoundButton";

type Stats = {
  total: number;
  completed: number;
  unfinished: number;
  overdue: number;
};

export default function AppBar({
  name,
  role,
  stats,
}: {
  name: string;
  role: string | null;
  stats: Stats;
}) {
  // ตัวอักษรแรกของชื่อ (ข้ามสระนำ เช่น เ แ โ ไ ใ เพื่อให้ดูสมบูรณ์)
  const clean = name.trim().replace(/^[เแโไใ]+/, "");
  const initial = Array.from(clean)[0]?.toUpperCase() ?? "?";

  const tiles = [
    { type: "total", label: "สั่งทั้งหมด", value: stats.total },
    { type: "completed", label: "สำเร็จแล้ว", value: stats.completed },
    { type: "unfinished", label: "ยังไม่เสร็จ", value: stats.unfinished },
    { type: "overdue", label: "รอเกินเวลา", value: stats.overdue },
  ];

  return (
    <header className="appbar px-4 pb-6 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="flex items-center gap-3">
        <Link
          href="/profile"
          aria-label="โปรไฟล์"
          className="ios-press flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-white/25 text-lg font-bold ring-2 ring-white/60 backdrop-blur-md"
        >
          {initial}
        </Link>

        <div className="min-w-0 flex-1">
          <p className="truncate text-xs text-white/80">
            Hello, {name.trim() || "ผู้ใช้"}
          </p>
          <h1 className="truncate text-xl font-bold leading-tight">
            Transfer Rider
          </h1>
        </div>

        {(role === "porter" || role === "admin") && <HomeSoundButton />}
      </div>

      <div className="mt-5 grid grid-cols-4 gap-2">
        {tiles.map((t, i) => (
          <Link
            key={t.type}
            href={`/stats/${t.type}`}
            className={`enter ios-press rounded-2xl border px-1.5 py-2.5 text-center backdrop-blur-xl ${
              t.type === "overdue" && t.value > 0
                ? "border-rose-200/60 bg-rose-500/55"
                : "border-white/35 bg-white/20"
            }`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <p className="text-xl font-bold leading-none tabular-nums">{t.value}</p>
            <p className="mt-1 text-[10px] leading-tight text-white/90">{t.label}</p>
          </Link>
        ))}
      </div>
    </header>
  );
}