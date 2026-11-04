import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays,
  bangkokDateOf,
  bangkokDayStartISO,
  isDateStr,
  todayBangkok,
} from "@/lib/dates";

export const MAX_RANGE_DAYS = 92;
const MAX_ROWS = 20000;
const PAGE = 1000;
const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;

export const REPORT_SELECT =
  "id, job_no, status, priority, equipment, created_at, accepted_at, picked_up_at, completed_at, due_at, assigned_to, creator:profiles!created_by(full_name), assignee:profiles!assigned_to(full_name), from_loc:locations!from_location_id(name), to_loc:locations!to_location_id(name)";

export type ReportJob = {
  id: string;
  job_no: string;
  status: string;
  priority: string;
  equipment: string;
  created_at: string;
  accepted_at: string | null;
  picked_up_at: string | null;
  completed_at: string | null;
  due_at: string | null;
  assigned_to: string | null;
  creator: { full_name: string } | null;
  assignee: { full_name: string } | null;
  from_loc: { name: string } | null;
  to_loc: { name: string } | null;
};

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// อ่านช่วงวันที่จากที่อยู่หน้าเว็บ ตรวจค่า และจำกัดไม่เกิน 92 วัน
export function parseRange(sp: Params) {
  const today = todayBangkok();
  const rawFrom = one(sp.from);
  const rawTo = one(sp.to);

  let from = isDateStr(rawFrom) ? rawFrom : addDays(today, -6);
  let to = isDateStr(rawTo) ? rawTo : today;

  if (from > today) from = today;
  if (to > today) to = today;
  if (from > to) [from, to] = [to, from];

  let clamped = false;
  const earliest = addDays(to, -(MAX_RANGE_DAYS - 1));
  if (from < earliest) {
    from = earliest;
    clamped = true;
  }

  return { from, to, today, clamped };
}

// ดึงงานทั้งหมดในช่วงวันที่ (ทีละ 1,000 แถว สูงสุด 20,000 แถว)
export async function fetchReportJobs(
  supabase: SupabaseClient,
  from: string,
  to: string
) {
  const rows: ReportJob[] = [];
  const startISO = bangkokDayStartISO(from);
  const endISO = bangkokDayStartISO(addDays(to, 1));
  let truncated = false;

  for (let offset = 0; ; offset += PAGE) {
    if (offset >= MAX_ROWS) {
      truncated = true;
      break;
    }

    const { data, error } = await supabase
      .from("transfer_jobs")
      .select(REPORT_SELECT)
      .is("deleted_at", null)
      .gte("created_at", startISO)
      .lt("created_at", endISO)
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE - 1);

    if (error) {
      console.error("fetchReportJobs error:", error);
      return { rows, truncated, failed: true };
    }

    const batch = (data ?? []) as unknown as ReportJob[];
    rows.push(...batch);
    if (batch.length < PAGE) break;
  }

  return { rows, truncated, failed: false };
}

export type Stat = { count: number; mean: number | null; median: number | null };
export type Count = { label: string; value: number };

export type UnitStat = {
  label: string;
  total: number;
  completed: number;
  cancelled: number;
};

export type PorterStat = {
  id: string;
  name: string;
  accepted: number;
  completed: number;
  accept: number | null; // นาที เฉลี่ย จากส่งงานถึงรับงาน
  handling: number | null; // นาที เฉลี่ย จากรับงานถึงจบงาน
};

export type ShiftStat = {
  key: "morning" | "afternoon" | "night";
  label: string;
  range: string;
  total: number;
  completed: number;
  acceptMean: number | null;
};

export type Report = {
  from: string;
  to: string;
  total: number;
  completed: number;
  cancelled: number;
  unfinished: number;
  perDay: { label: string; date: string; value: number }[];
  perHour: { label: string; value: number }[];
  priority: Record<string, number>;
  equipment: Record<string, number>;
  byUnit: Count[]; // 8 อันดับแรก (ใช้ในไฟล์ Excel ชีตสรุป)
  unitsAll: UnitStat[]; // ทุกหน่วย
  byDest: Count[];
  porters: PorterStat[];
  shifts: ShiftStat[];
  accept: Stat;
  totalTime: Stat;
  onTime: number;
  late: number;
  onTimeRate: number | null;
};

const SHIFTS = [
  { key: "morning", label: "เช้า", range: "08:00–16:00" },
  { key: "afternoon", label: "บ่าย", range: "16:00–24:00" },
  { key: "night", label: "ดึก", range: "24:00–08:00" },
] as const;

// ชั่วโมง 8-15 = เช้า, 16-23 = บ่าย, 0-7 = ดึก
function shiftIndex(hour: number): 0 | 1 | 2 {
  if (hour >= 16) return 1;
  if (hour >= 8) return 0;
  return 2;
}

function minutesBetween(a: string | null, b: string | null): number | null {
  if (!a || !b) return null;
  const m = (Date.parse(b) - Date.parse(a)) / 60000;
  return Number.isFinite(m) && m >= 0 ? m : null;
}

function stat(values: number[]): Stat {
  if (values.length === 0) return { count: 0, mean: null, median: null };
  const sorted = [...values].sort((x, y) => x - y);
  const mid = Math.floor(sorted.length / 2);
  const median =
    sorted.length % 2 ? sorted[mid] : (sorted[mid - 1] + sorted[mid]) / 2;
  const mean = sorted.reduce((s, v) => s + v, 0) / sorted.length;
  return { count: sorted.length, mean, median };
}

function top(map: Map<string, number>, n: number): Count[] {
  return [...map.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, n)
    .map(([label, value]) => ({ label, value }));
}

export function buildReport(jobs: ReportJob[], from: string, to: string): Report {
  const perDayMap = new Map<string, number>();
  const hours = new Array<number>(24).fill(0);
  const priority: Record<string, number> = {
    emergency: 0,
    urgent: 0,
    normal: 0,
    general: 0,
  };
  const equipment: Record<string, number> = {
    stretcher: 0,
    oxygen_stretcher: 0,
    wheelchair: 0,
    oxygen_wheelchair: 0,
  };
  const unitMap = new Map<string, UnitStat>();
  const destMap = new Map<string, number>();
  const porterMap = new Map<
    string,
    { name: string; accepted: number; completed: number; accept: number[]; handling: number[] }
  >();
  const shiftTotal = [0, 0, 0];
  const shiftDone = [0, 0, 0];
  const shiftAccept: number[][] = [[], [], []];
  const acceptTimes: number[] = [];
  const totalTimes: number[] = [];

  let completed = 0;
  let cancelled = 0;
  let onTime = 0;
  let late = 0;
  const now = Date.now();

  for (const j of jobs) {
    const isDone = j.status === "completed";
    if (isDone) completed++;
    if (j.status === "cancelled") cancelled++;

    const day = bangkokDateOf(j.created_at);
    perDayMap.set(day, (perDayMap.get(day) ?? 0) + 1);

    const hour = new Date(Date.parse(j.created_at) + BKK_OFFSET_MS).getUTCHours();
    hours[hour]++;

    const s = shiftIndex(hour);
    shiftTotal[s]++;
    if (isDone) shiftDone[s]++;

    priority[j.priority] = (priority[j.priority] ?? 0) + 1;
    equipment[j.equipment] = (equipment[j.equipment] ?? 0) + 1;

    const unitName = j.creator?.full_name?.trim() || j.from_loc?.name || "ไม่ระบุ";
    const u = unitMap.get(unitName) ?? {
      label: unitName,
      total: 0,
      completed: 0,
      cancelled: 0,
    };
    u.total++;
    if (isDone) u.completed++;
    if (j.status === "cancelled") u.cancelled++;
    unitMap.set(unitName, u);

    const dest = j.to_loc?.name || "ไม่ระบุ";
    destMap.set(dest, (destMap.get(dest) ?? 0) + 1);

    const a = minutesBetween(j.created_at, j.accepted_at);
    if (a !== null) {
      acceptTimes.push(a);
      shiftAccept[s].push(a);
    }

    if (isDone) {
      const t = minutesBetween(j.created_at, j.completed_at);
      if (t !== null) totalTimes.push(t);
    }

    if (j.assigned_to) {
      const p = porterMap.get(j.assigned_to) ?? {
        name: j.assignee?.full_name?.trim() || "ไม่ระบุชื่อ",
        accepted: 0,
        completed: 0,
        accept: [],
        handling: [],
      };
      p.accepted++;
      if (a !== null) p.accept.push(a);
      if (isDone) {
        p.completed++;
        const h = minutesBetween(j.accepted_at, j.completed_at);
        if (h !== null) p.handling.push(h);
      }
      porterMap.set(j.assigned_to, p);
    }

    // รับงานทันเวลา: รับก่อนกำหนด หรือยังไม่มีคนรับและเลยกำหนดแล้ว
    if (j.due_at) {
      const due = Date.parse(j.due_at);
      if (j.accepted_at) {
        if (Date.parse(j.accepted_at) <= due) onTime++;
        else late++;
      } else if (j.status === "pending" && now > due) {
        late++;
      }
    }
  }

  const perDay: Report["perDay"] = [];
  for (let d = from; d <= to; d = addDays(d, 1)) {
    perDay.push({
      date: d,
      label: `${d.slice(8, 10)}/${d.slice(5, 7)}`,
      value: perDayMap.get(d) ?? 0,
    });
  }

  const unitsAll = [...unitMap.values()].sort((x, y) => y.total - x.total);

  const porters: PorterStat[] = [...porterMap.entries()]
    .map(([id, p]) => ({
      id,
      name: p.name,
      accepted: p.accepted,
      completed: p.completed,
      accept: stat(p.accept).mean,
      handling: stat(p.handling).mean,
    }))
    .sort((x, y) => y.completed - x.completed || y.accepted - x.accepted);

  const shifts: ShiftStat[] = SHIFTS.map((sh, i) => ({
    key: sh.key,
    label: sh.label,
    range: sh.range,
    total: shiftTotal[i],
    completed: shiftDone[i],
    acceptMean: stat(shiftAccept[i]).mean,
  }));

  const judged = onTime + late;

  return {
    from,
    to,
    total: jobs.length,
    completed,
    cancelled,
    unfinished: jobs.length - completed - cancelled,
    perDay,
    perHour: hours.map((value, h) => ({
      label: String(h).padStart(2, "0"),
      value,
    })),
    priority,
    equipment,
    byUnit: unitsAll.slice(0, 8).map((u) => ({ label: u.label, value: u.total })),
    unitsAll,
    byDest: top(destMap, 8),
    porters,
    shifts,
    accept: stat(acceptTimes),
    totalTime: stat(totalTimes),
    onTime,
    late,
    onTimeRate: judged > 0 ? Math.round((onTime / judged) * 100) : null,
  };
}