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
    {
      type: "total",
      label: "สั่งทั้งหมด",
      value: stats.total,
      tone: "border-sky-200/80 bg-sky-100/85 text-sky-900",
    },
    {
      type: "completed",
      label: "สำเร็จแล้ว",
      value: stats.completed,
      tone: "border-emerald-200/80 bg-emerald-100/85 text-emerald-900",
    },
    {
      type: "unfinished",
      label: "ยังไม่เสร็จ",
      value: stats.unfinished,
      tone: "border-amber-200/80 bg-amber-100/85 text-amber-900",
    },
    {
      type: "overdue",
      label: "รอเกินเวลา",
      value: stats.overdue,
      tone:
        "border-rose-200/80 bg-rose-100/85 text-rose-900" +
        (stats.overdue > 0 ? " ring-2 ring-rose-300/80" : ""),
    },
  ];

  return (
    <header className="appbar appbar-pad px-4 pt-[max(1.25rem,env(safe-area-inset-top))]">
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
            <h1 className="font-brand truncate text-xl font-extrabold italic leading-tight">
            Transfer Rider
          </h1>
        </div>

        {(role === "porter" || role === "admin") && <HomeSoundButton />}
      </div>

      <div className="appbar-tiles grid grid-cols-4 gap-2">
        {tiles.map((t, i) => (
          <Link
            key={t.type}
            href={`/stats/${t.type}`}
            className={`tile enter ios-press rounded-2xl border text-center backdrop-blur-xl ${t.tone}`}
            style={{ animationDelay: `${i * 60}ms` }}
          >
            <p className="tile-num font-bold leading-none tabular-nums">{t.value}</p>
            <div className="tile-label">
              <div>
                <span className="block pt-1 text-[10px] font-medium leading-tight opacity-80">
                  {t.label}
                </span>
              </div>
            </div>
          </Link>
        ))}
      </div>
    </header>
  );
}