import type { PorterStat, ShiftStat } from "@/lib/report";
import { formatDuration } from "@/lib/dates";

const fmt = (m: number | null) =>
  m === null ? "-" : formatDuration(m * 60000);

const SHIFT_STYLE: Record<ShiftStat["key"], { card: string; bar: string }> = {
  morning: { card: "bg-amber-100/80 text-amber-800", bar: "bg-amber-300" },
  afternoon: { card: "bg-tiffany-100/80 text-tiffany-600", bar: "bg-tiffany-500" },
  night: { card: "bg-navy-100/90 text-navy-700", bar: "bg-navy-700" },
};

export function ShiftCards({ shifts }: { shifts: ShiftStat[] }) {
  const total = shifts.reduce((s, x) => s + x.total, 0);

  return (
    <div>
      <div className="grid grid-cols-3 gap-2">
        {shifts.map((s) => (
          <div
            key={s.key}
            className={`rounded-2xl p-3 ${SHIFT_STYLE[s.key].card}`}
          >
            <p className="text-xs font-semibold">เวร{s.label}</p>
            <p className="text-[10px] opacity-70">{s.range}</p>
            <p className="mt-1.5 text-2xl font-bold leading-none">{s.total}</p>
            <p className="mt-1.5 text-[10px] opacity-80">
              {total ? Math.round((s.total / total) * 100) : 0}% · สำเร็จ{" "}
              {s.completed}
            </p>
            <p className="mt-0.5 text-[10px] opacity-80">
              รอรับเฉลี่ย {fmt(s.acceptMean)}
            </p>
          </div>
        ))}
      </div>

      {total > 0 && (
        <div className="mt-3 flex h-3 overflow-hidden rounded-full bg-white/70">
          {shifts.map((s, i) =>
            s.total > 0 ? (
              <div
                key={s.key}
                className={`hbar-grow h-full ${SHIFT_STYLE[s.key].bar}`}
                style={{
                  width: `${(s.total / total) * 100}%`,
                  animationDelay: `${i * 80}ms`,
                }}
              />
            ) : null
          )}
        </div>
      )}

      <p className="mt-2 text-[11px] text-navy-500">
        นับตามเวลาที่ส่งงาน (เวรเช้า 08:00-16:00, บ่าย 16:00-24:00, ดึก 24:00-08:00)
      </p>
    </div>
  );
}

export function PorterTable({ porters }: { porters: PorterStat[] }) {
  if (porters.length === 0) {
    return (
      <p className="text-sm text-navy-500">
        ยังไม่มีงานที่พนักงานรับในช่วงนี้
      </p>
    );
  }

  const max = Math.max(1, ...porters.map((p) => p.accepted));

  return (
    <div>
      <div className="mb-3 flex gap-4 text-[11px] text-navy-500">
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-navy-500" /> รับงาน
        </span>
        <span className="flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full bg-tiffany-500" /> สำเร็จ
        </span>
      </div>

      <ul className="space-y-3.5">
        {porters.map((p, i) => (
          <li key={p.id}>
            <div className="flex items-baseline justify-between gap-2 text-xs">
              <span className="truncate font-medium text-navy-700">{p.name}</span>
              <span className="shrink-0 text-navy-500">
                รับ {p.accepted} · สำเร็จ {p.completed}
              </span>
            </div>

            <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/70">
              <div
                className="hbar-grow h-full overflow-hidden rounded-full bg-navy-500"
                style={{
                  width: `${(p.accepted / max) * 100}%`,
                  animationDelay: `${i * 60}ms`,
                }}
              >
                <div
                  className="h-full bg-tiffany-500"
                  style={{
                    width: `${p.accepted ? (p.completed / p.accepted) * 100 : 0}%`,
                  }}
                />
              </div>
            </div>

            <p className="mt-1 text-[11px] text-navy-500">
              รอรับเฉลี่ย {fmt(p.accept)} · ปฏิบัติงานเฉลี่ย {fmt(p.handling)}
            </p>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-[11px] text-navy-500">
        ใช้ประกอบการบริหารงานเท่านั้น จำนวนงานอย่างเดียวไม่ใช่ตัววัดผลงานที่ยุติธรรมทั้งหมด
        เพราะโซน เวร และความยากของงานต่างกัน
      </p>
    </div>
  );
}