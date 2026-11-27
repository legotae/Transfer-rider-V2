type Datum = { label: string; value: number };

// กราฟแท่งแนวตั้ง (เช่น งานรายวัน / รายชั่วโมง)
export function BarChart({
  data,
  color = "bg-navy-700",
  labelEvery = 1,
  height = 150,
  unit = "งาน",
}: {
  data: Datum[];
  color?: string;
  labelEvery?: number;
  height?: number;
  unit?: string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const showValues = data.length <= 24;

  return (
    <div>
      <div className="flex items-end gap-[3px]" style={{ height }}>
        {data.map((d, i) => (
          <div
            key={`${d.label}-${i}`}
            title={`${d.label}: ${d.value} ${unit}`}
            className="flex h-full flex-1 flex-col items-center justify-end"
          >
            {showValues && d.value > 0 && (
              <span className="mb-0.5 text-[9px] font-semibold leading-none text-navy-700">
                {d.value}
              </span>
            )}
            <div
              className={`bar-grow w-full rounded-t-md ${color}`}
              style={{
                height: `calc((100% - 14px) * ${d.value / max})`,
                minHeight: d.value > 0 ? 3 : 0,
                animationDelay: `${Math.min(i, 30) * 15}ms`,
              }}
            />
          </div>
        ))}
      </div>

      <div className="relative mt-1 h-4">
        {data.map((d, i) =>
          i % labelEvery === 0 ? (
            <span
              key={`${d.label}-${i}`}
              className="absolute -translate-x-1/2 text-[9px] text-navy-500"
              style={{ left: `${((i + 0.5) / data.length) * 100}%` }}
            >
              {d.label}
            </span>
          ) : null
        )}
      </div>
    </div>
  );
}

// กราฟแท่งแนวนอน (เช่น หน่วยที่ส่งงาน / อุปกรณ์)
export function HBarList({
  items,
  color = "bg-navy-500",
}: {
  items: (Datum & { color?: string })[];
  color?: string;
}) {
  const max = Math.max(1, ...items.map((x) => x.value));
  const sum = items.reduce((s, x) => s + x.value, 0);

  if (items.length === 0) {
    return <p className="text-sm text-navy-500">ไม่มีข้อมูล</p>;
  }

  return (
    <ul className="space-y-3">
      {items.map((it, i) => (
        <li key={it.label}>
          <div className="flex items-baseline justify-between gap-2 text-xs">
            <span className="truncate font-medium text-navy-700">{it.label}</span>
            <span className="shrink-0 text-navy-500">
              {it.value} · {sum ? Math.round((it.value / sum) * 100) : 0}%
            </span>
          </div>
          <div className="mt-1 h-2.5 overflow-hidden rounded-full bg-white/70">
            <div
              className={`hbar-grow h-full rounded-full ${it.color ?? color}`}
              style={{
                width: `${(it.value / max) * 100}%`,
                animationDelay: `${i * 60}ms`,
              }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

// กราฟโดนัท (เช่น สัดส่วนความเร่งด่วน)
export function Donut({
  slices,
}: {
  slices: { label: string; value: number; color: string }[];
}) {
  const total = slices.reduce((s, x) => s + x.value, 0);
  const R = 40;
  const C = 2 * Math.PI * R;
  let acc = 0;

  return (
    <div className="flex items-center gap-4">
      <div className="relative h-32 w-32 shrink-0">
        <svg viewBox="0 0 100 100" className="h-full w-full -rotate-90">
          <circle
            cx="50"
            cy="50"
            r={R}
            fill="none"
            stroke="rgba(255,255,255,0.75)"
            strokeWidth="14"
          />
          {total > 0 &&
            slices
              .filter((s) => s.value > 0)
              .map((s) => {
                const len = (s.value / total) * C;
                const el = (
                  <circle
                    key={s.label}
                    cx="50"
                    cy="50"
                    r={R}
                    fill="none"
                    stroke={s.color}
                    strokeWidth="14"
                    strokeDasharray={`${len} ${C - len}`}
                    strokeDashoffset={-acc}
                  />
                );
                acc += len;
                return el;
              })}
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-xl font-bold leading-none">{total}</span>
          <span className="text-[10px] text-navy-500">งาน</span>
        </div>
      </div>

      <ul className="min-w-0 flex-1 space-y-1.5 text-xs">
        {slices.map((s) => (
          <li key={s.label} className="flex items-center gap-2">
            <span
              className="h-2.5 w-2.5 shrink-0 rounded-full"
              style={{ backgroundColor: s.color }}
            />
            <span className="flex-1 truncate text-navy-700">{s.label}</span>
            <span className="shrink-0 font-semibold">
              {s.value}
              <span className="ml-1 font-normal text-navy-500">
                ({total ? Math.round((s.value / total) * 100) : 0}%)
              </span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}