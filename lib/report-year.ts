import type { SupabaseClient } from "@supabase/supabase-js";
import { todayBangkok } from "@/lib/dates";

export const MONTHS_SHORT = [
  "ม.ค.", "ก.พ.", "มี.ค.", "เม.ย.", "พ.ค.", "มิ.ย.",
  "ก.ค.", "ส.ค.", "ก.ย.", "ต.ค.", "พ.ย.", "ธ.ค.",
];

export const MONTHS_FULL = [
  "มกราคม", "กุมภาพันธ์", "มีนาคม", "เมษายน", "พฤษภาคม", "มิถุนายน",
  "กรกฎาคม", "สิงหาคม", "กันยายน", "ตุลาคม", "พฤศจิกายน", "ธันวาคม",
];

export type MonthRow = { mo: number; total: number; completed: number; cancelled: number };
export type YearRow = { yr: number; total: number; completed: number; cancelled: number };

type Params = Record<string, string | string[] | undefined>;

export function currentYearBangkok(): number {
  return Number(todayBangkok().slice(0, 4));
}

// อ่านปี (ค.ศ.) จากที่อยู่หน้าเว็บ ถ้าไม่ถูกต้องใช้ปีปัจจุบัน
export function parseYear(sp: Params): number {
  const raw = Array.isArray(sp.year) ? sp.year[0] : sp.year;
  const current = currentYearBangkok();
  const y = Number.parseInt(raw ?? "", 10);
  return Number.isInteger(y) && y >= 2020 && y <= current ? y : current;
}

type RawRow = {
  mo?: number;
  yr?: number;
  total: number | string;
  completed: number | string;
  cancelled: number | string;
};

export async function fetchYearData(supabase: SupabaseClient, year: number) {
  const [m, y] = await Promise.all([
    supabase.rpc("report_monthly", { p_year: year }),
    supabase.rpc("report_yearly"),
  ]);

  if (m.error) console.error("report_monthly error:", m.error);
  if (y.error) console.error("report_yearly error:", y.error);

  const byMonth = new Map<number, MonthRow>();
  for (const r of (m.data ?? []) as RawRow[]) {
    byMonth.set(Number(r.mo), {
      mo: Number(r.mo),
      total: Number(r.total),
      completed: Number(r.completed),
      cancelled: Number(r.cancelled),
    });
  }

  const months: MonthRow[] = Array.from(
    { length: 12 },
    (_, i) => byMonth.get(i + 1) ?? { mo: i + 1, total: 0, completed: 0, cancelled: 0 }
  );

  const years: YearRow[] = ((y.data ?? []) as RawRow[]).map((r) => ({
    yr: Number(r.yr),
    total: Number(r.total),
    completed: Number(r.completed),
    cancelled: Number(r.cancelled),
  }));

  return { months, years, failed: !!(m.error || y.error) };
}