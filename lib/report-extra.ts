import type { SupabaseClient } from "@supabase/supabase-js";
import { addDays, bangkokDayStartISO } from "@/lib/dates";
import { fetchExtraTypes, type ExtraCategory, type ExtraType } from "@/lib/extra";
import { SHIFT_LABEL, SHIFT_RANGE, type Scope, type Shift } from "@/lib/report";

const PAGE = 1000;
const BATCH = 5;
const MAX_ROWS = 50000;

// ไม่ดึง HN (รายงานและไฟล์ส่งออกไม่มี HN)
const SELECT =
  "id, task_no, porter_id, task_type, category, status, started_at, ended_at, shift, porter:profiles!porter_id(full_name), type:extra_task_types!task_type(label)";

export type ExtraRow = {
  id: string;
  task_no: string;
  porter_id: string;
  task_type: string;
  category: ExtraCategory;
  status: "running" | "done";
  started_at: string;
  ended_at: string | null;
  shift: Shift | null;
  porter: { full_name: string } | null;
  type: { label: string } | null;
};

// ดึงงานเสริมตามขอบเขตและสิทธิ์ (พนักงานเปล = ของตัวเอง / แอดมิน = ตามตัวกรองเวร+พนักงาน / ผู้สั่งงาน = ทั้งหมด)
export async function fetchExtraRows(
  supabase: SupabaseClient,
  scope: Scope,
  role: string | null,
  userId: string
) {
  const rows: ExtraRow[] = [];
  const types = await fetchExtraTypes(supabase, false);

  const startISO = bangkokDayStartISO(scope.from);
  const endISO = bangkokDayStartISO(addDays(scope.to, 1));

  const shift = role === "admin" ? scope.filters.shift : undefined;
  const porterId =
    role === "porter" ? userId : role === "admin" ? scope.filters.porterId : undefined;

  let truncated = false;

  const page = async (offset: number) => {
    let q = supabase
      .from("porter_tasks")
      .select(SELECT)
      .is("deleted_at", null)
      .gte("started_at", startISO)
      .lt("started_at", endISO);

    if (shift) q = q.eq("shift", shift);
    if (porterId) q = q.eq("porter_id", porterId);

    return q
      .order("started_at", { ascending: true })
      .order("id", { ascending: true })
      .range(offset, offset + PAGE - 1);
  };

  for (let offset = 0; offset < MAX_ROWS; offset += PAGE * BATCH) {
    const offsets = Array.from({ length: BATCH }, (_, i) => offset + i * PAGE);
    const results = await Promise.all(offsets.map((o) => page(o)));

    let allFull = true;
    for (const res of results) {
      if (res.error) {
        console.error("fetchExtraRows error:", res.error);
        return { rows, types, truncated, failed: true };
      }
      const batch = (res.data ?? []) as unknown as ExtraRow[];
      rows.push(...batch);
      if (batch.length < PAGE) allFull = false;
    }

    if (!allFull) break;
    if (offset + PAGE * BATCH >= MAX_ROWS) truncated = true;
  }

  return { rows, types, truncated, failed: false };
}

export type ExtraTypeStat = {
  value: string;
  label: string;
  category: ExtraCategory;
  count: number;
  running: number;
  avg: number | null; // นาที (เฉพาะงานจับเวลาที่จบแล้ว)
  median: number | null;
};

export type ExtraPorterStat = {
  id: string;
  name: string;
  total: number;
  timed: number;
  avg: number | null;
};

export type ExtraShiftStat = {
  key: Shift;
  label: string;
  range: string;
  total: number;
};

export type ExtraReport = {
  total: number;
  instant: number;
  timed: number;
  running: number;
  byType: ExtraTypeStat[];
  shifts: ExtraShiftStat[];
  porters: ExtraPorterStat[];
};

function mean(v: number[]): number | null {
  return v.length ? v.reduce((s, x) => s + x, 0) / v.length : null;
}

function median(v: number[]): number | null {
  if (!v.length) return null;
  const s = [...v].sort((a, b) => a - b);
  const mid = Math.floor(s.length / 2);
  return s.length % 2 ? s[mid] : (s[mid - 1] + s[mid]) / 2;
}

function shiftOf(r: ExtraRow): Shift {
  if (r.shift) return r.shift;
  const hour = new Date(Date.parse(r.started_at) + 7 * 3600 * 1000).getUTCHours();
  return hour >= 16 ? "afternoon" : hour >= 8 ? "morning" : "night";
}

export function buildExtraReport(rows: ExtraRow[], types: ExtraType[]): ExtraReport {
  const typeMap = new Map<string, { count: number; running: number; dur: number[] }>();
  const shiftMap: Record<Shift, number> = { morning: 0, afternoon: 0, night: 0 };
  const porterMap = new Map<string, { name: string; total: number; timed: number; dur: number[] }>();

  let instant = 0;
  let timed = 0;
  let running = 0;

  for (const r of rows) {
    const mins =
      r.category === "timed" && r.status === "done" && r.ended_at
        ? (Date.parse(r.ended_at) - Date.parse(r.started_at)) / 60000
        : null;
    const valid = mins !== null && Number.isFinite(mins) && mins >= 0 ? mins : null;

    if (r.category === "instant") instant++;
    else timed++;
    if (r.status === "running") running++;

    const t = typeMap.get(r.task_type) ?? { count: 0, running: 0, dur: [] };
    t.count++;
    if (r.status === "running") t.running++;
    if (valid !== null) t.dur.push(valid);
    typeMap.set(r.task_type, t);

    shiftMap[shiftOf(r)]++;

    const p = porterMap.get(r.porter_id) ?? {
      name: r.porter?.full_name?.trim() || "ไม่ระบุชื่อ",
      total: 0,
      timed: 0,
      dur: [],
    };
    p.total++;
    if (r.category === "timed") p.timed++;
    if (valid !== null) p.dur.push(valid);
    porterMap.set(r.porter_id, p);
  }

  return {
    total: rows.length,
    instant,
    timed,
    running,
    // แสดงทุกประเภทที่แสดงอยู่ + ประเภทที่ซ่อนแต่มีข้อมูลในช่วงนี้
    byType: types
      .filter((meta) => meta.isActive || typeMap.has(meta.value))
      .map((meta) => {
        const t = typeMap.get(meta.value) ?? { count: 0, running: 0, dur: [] };
        return {
          value: meta.value,
          label: meta.label,
          category: meta.category,
          count: t.count,
          running: t.running,
          avg: mean(t.dur),
          median: median(t.dur),
        };
      }),
    shifts: (["morning", "afternoon", "night"] as Shift[]).map((key) => ({
      key,
      label: SHIFT_LABEL[key],
      range: SHIFT_RANGE[key],
      total: shiftMap[key],
    })),
    porters: [...porterMap.entries()]
      .map(([id, p]) => ({
        id,
        name: p.name,
        total: p.total,
        timed: p.timed,
        avg: mean(p.dur),
      }))
      .sort((a, b) => b.total - a.total),
  };
}