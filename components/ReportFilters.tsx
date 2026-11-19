"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import Segmented from "@/components/Segmented";
import SearchSelect, { type SearchOption } from "@/components/SearchSelect";
import { addDays } from "@/lib/dates";

type Mode = "range" | "year" | "all";

export type FilterState = {
  mode: Mode;
  from: string;
  to: string;
  y: number; // ปีของโหมดรายปี (ค.ศ.)
  shift: string; // all | morning | afternoon | night
  unit: string; // "" = ทุกตึก
  porter: string; // "" = ทุกคน
  year: number; // ปีของส่วน "ยอดรายปี" ท้ายหน้า
};

const SHIFTS = [
  { value: "all", label: "ทั้งหมด" },
  { value: "morning", label: "เช้า" },
  { value: "afternoon", label: "บ่าย" },
  { value: "night", label: "ดึก" },
];

const rowInput =
  "min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-navy-900 outline-none";

export default function ReportFilters({
  basePath,
  cur,
  today,
  isAdmin,
  years,
  units,
  porters,
}: {
  basePath: string;
  cur: FilterState;
  today: string;
  isAdmin: boolean;
  years: number[];
  units: SearchOption[];
  porters: SearchOption[];
}) {
  const router = useRouter();

  function href(patch: Partial<FilterState>): string {
    const n = { ...cur, ...patch };
    const p = new URLSearchParams();

    if (isAdmin && n.mode !== "range") p.set("mode", n.mode);
    if (n.mode === "range") {
      p.set("from", n.from);
      p.set("to", n.to);
    }
    if (n.mode === "year") p.set("y", String(n.y));
    if (isAdmin) {
      if (n.shift !== "all") p.set("shift", n.shift);
      if (n.unit) p.set("unit", n.unit);
      if (n.porter) p.set("porter", n.porter);
    }
    p.set("year", String(n.year));
    return `${basePath}?${p.toString()}`;
  }

  const go = (patch: Partial<FilterState>) => router.push(href(patch));

  const last7 = { mode: "range" as Mode, from: addDays(today, -6), to: today };

  const rangeItems = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  const hasAdvanced = cur.shift !== "all" || !!cur.unit || !!cur.porter;

  return (
    <div className="space-y-3">
      {/* ช่วงเวลา: ช่วงวันที่ / รายปี / ทั้งหมด (แอดมิน) */}
      {isAdmin && (
        <Segmented
          items={[
            {
              label: "ช่วงวันที่",
              href: cur.mode === "range" ? href({}) : href(last7),
              active: cur.mode === "range",
            },
            { label: "รายปี", href: href({ mode: "year" }), active: cur.mode === "year" },
            { label: "ทั้งหมด", href: href({ mode: "all" }), active: cur.mode === "all" },
          ]}
        />
      )}

      {cur.mode === "range" && (
        <>
          <Segmented
            items={rangeItems.map((r) => ({
              label: r.label,
              href: href({ mode: "range", from: r.f, to: r.t }),
              active: cur.from === r.f && cur.to === r.t,
            }))}
          />

          <div className="ios-group">
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ตั้งแต่วันที่</span>
              <input
                key={`from-${cur.from}`}
                type="date"
                defaultValue={cur.from}
                max={today}
                onChange={(e) => {
                  if (e.target.value) go({ from: e.target.value });
                }}
                className={rowInput}
              />
            </label>
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ถึงวันที่</span>
              <input
                key={`to-${cur.to}`}
                type="date"
                defaultValue={cur.to}
                max={today}
                onChange={(e) => {
                  if (e.target.value) go({ to: e.target.value });
                }}
                className={rowInput}
              />
            </label>
          </div>
        </>
      )}

      {isAdmin && cur.mode === "year" && (
        <div className="flex flex-wrap gap-2">
          {years.map((y) => (
            <Link
              key={y}
              href={href({ mode: "year", y })}
              className={`chip-choice rounded-full px-4 py-2 text-sm font-semibold ${
                y === cur.y ? "tint-ink" : "ios-card text-navy-700"
              }`}
            >
              พ.ศ. {y + 543}
            </Link>
          ))}
        </div>
      )}

      {/* ตัวกรองเวร / ตึก / พนักงานเปล (แอดมิน) */}
      {isAdmin && (
        <div className="ios-card relative z-20 space-y-4 p-4">
          <div>
            <p className="mb-1.5 text-xs font-semibold text-navy-500">
              เวร (นับตามเวลาที่ส่งงาน)
            </p>
            <Segmented
              items={SHIFTS.map((s) => ({
                label: s.label,
                href: href({ shift: s.value }),
                active: cur.shift === s.value,
              }))}
            />
          </div>

          <div>
            <label
              htmlFor="f-unit"
              className="mb-1.5 block text-xs font-semibold text-navy-500"
            >
              ตึก / หน่วยที่ส่งงาน
            </label>
            <SearchSelect
              id="f-unit"
              name="unit"
              options={[{ value: "all", label: "ทุกตึก / หน่วย" }, ...units]}
              value={cur.unit || "all"}
              onChange={(v) => go({ unit: v === "all" ? "" : v })}
              placeholder="พิมพ์ชื่อตึก"
            />
          </div>

          <div>
            <label
              htmlFor="f-porter"
              className="mb-1.5 block text-xs font-semibold text-navy-500"
            >
              พนักงานเปล
            </label>
            <SearchSelect
              id="f-porter"
              name="porter"
              options={[{ value: "all", label: "พนักงานเปลทุกคน" }, ...porters]}
              value={cur.porter || "all"}
              onChange={(v) => go({ porter: v === "all" ? "" : v })}
              placeholder="พิมพ์ชื่อพนักงาน"
            />
          </div>

          {hasAdvanced && (
            <Link
              href={href({ shift: "all", unit: "", porter: "" })}
              className="block text-center text-sm font-semibold text-tiffany-600"
            >
              ล้างตัวกรองเวร / ตึก / พนักงาน
            </Link>
          )}
        </div>
      )}
    </div>
  );
}