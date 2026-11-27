import type { SupabaseClient } from "@supabase/supabase-js";
import {
  addDays,
  bangkokDateOf,
  bangkokDayStartISO,
  isDateStr,
  todayBangkok,
} from "@/lib/dates";
import { MONTHS_SHORT } from "@/lib/report-year";

export const MAX_RANGE_DAYS = 92;
const MAX_ROWS = 50000;
const PAGE = 1000;
const BATCH = 5;
const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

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

// ===== ตัวกรองและขอบเขตของรายงาน =====
export type Shift = "morning" | "afternoon" | "night";
export type ReportMode = "range" | "year" | "all";

export type ReportFilters = {
  shift?: Shift;
  porterId?: string;
  unitId?: string;
};

export type Scope = {
  mode: ReportMode;
  from: string;
  to: string;
  today: string;
  clamped: boolean;
  y: number; // ปี (ค.ศ.) ของโหมดรายปี
  filters: ReportFilters;
};

export const SHIFT_LABEL: Record<Shift, string> = {
  morning: "เช้า",
  afternoon: "บ่าย",
  night: "ดึก",
};

export const SHIFT_RANGE: Record<Shift, string> = {
  morning: "08:00–16:00",
  afternoon: "16:00–24:00",
  night: "24:00–08:00",
};

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

// อ่านช่วงวันที่จากที่อยู่หน้าเว็บ ตรวจค่า และจำกัดไม่เกิน 92 วัน (โหมดช่วงวันที่)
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

// ตีความตัวกรองจากที่อยู่หน้าเว็บ (ตัวกรองขั้นสูงใช้ได้เฉพาะแอดมิน)
export async function resolveScope(
  supabase: SupabaseClient,
  sp: Params,
  role: string | null
): Promise<Scope> {
  const today = todayBangkok();
  const currentYear = Number(today.slice(0, 4));
  const isAdmin = role === "admin";

  const rawMode = one(sp.mode);
  const mode: ReportMode =
    isAdmin && (rawMode === "year" || rawMode === "all") ? rawMode : "range";

  const filters: ReportFilters = {};
  if (isAdmin) {
    const shift = one(sp.shift);
    if (shift === "morning" || shift === "afternoon" || shift === "night") {
      filters.shift = shift;
    }
    const unit = one(sp.unit);
    if (unit && UUID_RE.test(unit)) filters.unitId = unit;
    const porter = one(sp.porter);
    if (porter && UUID_RE.test(porter)) filters.porterId = porter;
  }

  const yParam = Number.parseInt(one(sp.y) ?? "", 10);
  const y =
    Number.isInteger(yParam) && yParam >= 2020 && yParam <= currentYear
      ? yParam
      : currentYear;

  if (mode === "year") {
    return {
      mode,
      from: `${y}-01-01`,
      to: y === currentYear ? today : `${y}-12-31`,
      today,
      clamped: false,
      y,
      filters,
    };
  }

  if (mode === "all") {
    const { data } = await supabase
      .from("transfer_jobs")
      .select("created_at")
      .is("deleted_at", null)
      .order("created_at", { ascending: true })
      .limit(1);
    const first = data?.[0]?.created_at as string | undefined;
    return {
      mode,
      from: first ? bangkokDateOf(first) : today,
      to: today,
      today,
      clamped: false,
      y,
      filters,
    };
  }

  const r = parseRange(sp);
  return { mode, from: r.from, to: r.to, today, clamped: r.clamped, y, filters };
}

// พารามิเตอร์ที่อยู่หน้าเว็บของขอบเขตนี้ (ใช้สร้างลิงก์ส่งออก/ปุ่มย้อนกลับ)
export function scopeParams(scope: Scope, role: string | null): URLSearchParams {
  const p = new URLSearchParams();
  if (role === "admin") {
    if (scope.mode !== "range") p.set("mode", scope.mode);
    if (scope.mode === "year") p.set("y", String(scope.y));
    if (scope.filters.shift) p.set("shift", scope.filters.shift);
    if (scope.filters.unitId) p.set("unit", scope.filters.unitId);
    if (scope.filters.porterId) p.set("porter", scope.filters.porterId);
  }
  if (scope.mode === "range") {
    p.set("from", scope.from);
    p.set("to", scope.to);
  }
  return p;
}

// ข้อความอธิบายตัวกรองที่ใช้อยู่ (แสดงในรายงานและไฟล์ Excel)
export async function scopeLabels(
  supabase: SupabaseClient,
  scope: Scope,
  role: string | null
): Promise<string[]> {
  const out: string[] = [];

  if (scope.mode === "year") out.push(`ปี พ.ศ. ${scope.y + 543}`);
  else if (scope.mode === "all") out.push("ข้อมูลทั้งหมดตั้งแต่เริ่มใช้ระบบ");

  const f = role === "admin" ? scope.filters : {};
  if (f.shift) out.push(`เวร${SHIFT_LABEL[f.shift]} (${SHIFT_RANGE[f.shift]})`);

  const ids = [f.unitId, f.porterId].filter((x): x is string => !!x);
  if (ids.length > 0) {
    const { data } = await supabase
      .from("profiles")
      .select("id, full_name")
      .in("id", ids);
    const nameOf = (id?: string) =>
      (data ?? []).find((p) => p.id === id)?.full_name?.trim() || "ไม่พบชื่อ";
    if (f.unitId) out.push(`ตึก/หน่วย: ${nameOf(f.unitId)}`);
    if (f.porterId) out.push(`พนักงานเปล: ${nameOf(f.porterId)}`);
  }

  if (role === "porter") out.push("เฉพาะงานที่ผู้ส่งออกรับไว้");
  return out;
}

// ===== ดึงข้อมูล =====
// ดึงทีละ 1,000 แถว ครั้งละ 5 ชุดพร้อมกัน สูงสุด 50,000 แถว
export async function fetchReportJobs(
  supabase: SupabaseClient,
  from: string,
  to: string,
  filters: ReportFilters = {}
) {
  const rows: ReportJob[] = [];
  const startISO = bangkokDayStartISO(from);
  const endISO = bangkokDayStartISO(addDays(to, 1));
  let truncated = false;

  const page = async (offset: number) => {
    let q = supabase
      .from("transfer_jobs")
      .select(REPORT_SELECT)
      .is("deleted_at", null)
      .gte("created_at", startISO)
      .lt("created_at", endISO);

    if (filters.shift) q = q.eq("shift", filters.shift);
    if (filters.porterId) q = q.eq("assigned_to", filters.porterId);
    if (filters.unitId) q = q.eq("created_by", filters.unitId);

    return q
      .order("created_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE - 1);
  };

  for (let offset = 0; offset < MAX_ROWS; offset += PAGE * BATCH) {
    const offsets = Array.from({ length: BATCH }, (_, i) => offset + i * PAGE);
    const results = await Promise.all(offsets.map((o) => page(o)));

    let allFull = true;
    for (const res of results) {
      if (res.error) {
        console.error("fetchReportJobs error:", res.error);
        return { rows, truncated, failed: true };
      }
      const batch = (res.data ?? []) as unknown as ReportJob[];
      rows.push(...batch);
      if (batch.length < PAGE) allFull = false;
    }

    if (!allFull) break;
    if (offset + PAGE * BATCH >= MAX_ROWS) truncated = true;
  }

  return { rows, truncated, failed: false };
}

// ดึงงานตามขอบเขต โดยบังคับสิทธิ์ตามบทบาท (พนักงานเปล = เฉพาะงานของตัวเอง, แอดมิน = ตามตัวกรอง)
export async function loadReport(
  supabase: SupabaseClient,
  scope: Scope,
  role: string | null,
  userId: string
) {
  const filters: ReportFilters =
    role === "porter"
      ? { porterId: userId }
      : role === "admin"
        ? scope.filters
        : {};
  return fetchReportJobs(supabase, scope.from, scope.to, filters);
}

// ===== คำนวณตัวเลข =====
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
  key: Shift;
  label: string;
  range: string;
  total: number;
  completed: number;
  acceptMean: number | null;
};

export type Report = {
  from: string;
  to: string;
  days: number;
  granularity: "day" | "month";
  total: number;
  completed: number;
  cancelled: number;
  unfinished: number;
  perDay: { label: string; date: string; value: number }[];
  perMonth: { label: string; date: string; value: number }[];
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

const SHIFTS: { key: Shift }[] = [
  { key: "morning" },
  { key: "afternoon" },
  { key: "night" },
];

// ชั่วโมง 8-15 = เช้า, 16-23 = บ่าย, 0-7 = ดึก
function shiftIndex(hour: number): 0 | 1 | 2 {
  if (hour >= 16) return 1;
  if (hour >= 8) return 0;
  return 2;
}

function daysBetween(from: string, to: string): number {
  return Math.round(
    (Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86400000
  );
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
  const perMonthMap = new Map<string, number>();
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
    const monthKey = day.slice(0, 7);
    perMonthMap.set(monthKey, (perMonthMap.get(monthKey) ?? 0) + 1);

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

  // ช่วงไม่เกิน 92 วัน = กราฟรายวัน / ยาวกว่านั้น = กราฟรายเดือน
  const days = daysBetween(from, to) + 1;
  const granularity: "day" | "month" = days <= MAX_RANGE_DAYS ? "day" : "month";

  const perDay: Report["perDay"] = [];
  const perMonth: Report["perMonth"] = [];

  if (granularity === "day") {
    for (let d = from; d <= to; d = addDays(d, 1)) {
      perDay.push({
        date: d,
        label: `${d.slice(8, 10)}/${d.slice(5, 7)}`,
        value: perDayMap.get(d) ?? 0,
      });
    }
  } else {
    let yy = Number(from.slice(0, 4));
    let mm = Number(from.slice(5, 7));
    const endKey = to.slice(0, 7);
    for (let guard = 0; guard < 600; guard++) {
      const key = `${yy}-${String(mm).padStart(2, "0")}`;
      perMonth.push({
        date: key,
        label: `${MONTHS_SHORT[mm - 1]} ${String((yy + 543) % 100).padStart(2, "0")}`,
        value: perMonthMap.get(key) ?? 0,
      });
      if (key >= endKey) break;
      mm += 1;
      if (mm > 12) {
        mm = 1;
        yy += 1;
      }
    }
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
    label: SHIFT_LABEL[sh.key],
    range: SHIFT_RANGE[sh.key],
    total: shiftTotal[i],
    completed: shiftDone[i],
    acceptMean: stat(shiftAccept[i]).mean,
  }));

  const judged = onTime + late;

  return {
    from,
    to,
    days,
    granularity,
    total: jobs.length,
    completed,
    cancelled,
    unfinished: jobs.length - completed - cancelled,
    perDay,
    perMonth,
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