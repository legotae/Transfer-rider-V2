import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import { parseRange, fetchReportJobs, buildReport } from "@/lib/report";
import {
  statusLabel,
  priorityLabel,
  equipmentLabel,
  formatTime,
} from "@/lib/jobs";
import { bangkokDateOf } from "@/lib/dates";

export const runtime = "nodejs";

const PRIORITY_ORDER = ["emergency", "urgent", "normal", "general"];
const EQUIPMENT_ORDER = [
  "stretcher",
  "oxygen_stretcher",
  "wheelchair",
  "oxygen_wheelchair",
];

// กันสูตรใน Excel: ข้อความที่ขึ้นต้นด้วย = + - @ จะถูกมองเป็นสูตร
function safe(v: string | null | undefined): string {
  const s = (v ?? "").trim();
  return /^[=+\-@\t\r]/.test(s) ? `'${s}` : s;
}

function mins(a: string | null, b: string | null): number | null {
  if (!a || !b) return null;
  const m = (Date.parse(b) - Date.parse(a)) / 60000;
  return Number.isFinite(m) && m >= 0 ? Math.round(m * 10) / 10 : null;
}

const round1 = (v: number | null) => (v === null ? "-" : Math.round(v * 10) / 10);

const headerFill: ExcelJS.Fill = {
  type: "pattern",
  pattern: "solid",
  fgColor: { argb: "FF2F4B73" },
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const { from, to } = parseRange(Object.fromEntries(url.searchParams.entries()));

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return new Response("Unauthorized", { status: 401 });

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (me?.role !== "admin" && me?.role !== "dispatcher") {
    return new Response("Forbidden", { status: 403 });
  }

  const { rows, truncated, failed } = await fetchReportJobs(supabase, from, to);
  if (failed) return new Response("โหลดข้อมูลไม่สำเร็จ", { status: 500 });

  const report = buildReport(rows, from, to);

  const wb = new ExcelJS.Workbook();
  wb.creator = "Transfer Rider";
  wb.created = new Date();

  // ===== ชีต 1: สรุป =====
  const sum = wb.addWorksheet("สรุป");
  sum.columns = [{ width: 38 }, { width: 18 }, { width: 18 }];

  sum.addRow(["รายงานสรุปงานเปล Transfer Rider"]).font = { bold: true, size: 14 };
  sum.addRow([`ช่วงวันที่ ${from} ถึง ${to}`]);
  sum.addRow([
    `จัดทำเมื่อ ${new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}`,
  ]);
  sum.addRow(["ไฟล์นี้ไม่มี HN และหมายเหตุของใบงาน"]);
  if (truncated) sum.addRow(["หมายเหตุ: ข้อมูลเกิน 20,000 งาน แสดงเฉพาะส่วนแรก"]);
  sum.addRow([]);

  const section = (title: string, cols: string[]) => {
    sum.addRow([]);
    const t = sum.addRow([title]);
    t.font = { bold: true };
    const h = sum.addRow(cols);
    h.font = { bold: true, color: { argb: "FFFFFFFF" } };
    h.fill = headerFill;
  };

  section("ตัวชี้วัดหลัก", ["ตัวชี้วัด", "ค่า"]);
  sum.addRow(["จำนวนงานทั้งหมด", report.total]);
  sum.addRow(["สำเร็จแล้ว", report.completed]);
  sum.addRow(["ยกเลิก", report.cancelled]);
  sum.addRow(["ยังไม่สำเร็จ", report.unfinished]);
  sum.addRow(["เวลารอรับงานเฉลี่ย (นาที)", round1(report.accept.mean)]);
  sum.addRow(["เวลารอรับงานมัธยฐาน (นาที)", round1(report.accept.median)]);
  sum.addRow(["เวลาทั้งงานเฉลี่ย (นาที)", round1(report.totalTime.mean)]);
  sum.addRow(["เวลาทั้งงานมัธยฐาน (นาที)", round1(report.totalTime.median)]);
  sum.addRow([
    "รับงานทันเวลา (%)",
    report.onTimeRate === null ? "-" : report.onTimeRate,
  ]);
  sum.addRow(["รับงานทันเวลา (งาน)", report.onTime]);
  sum.addRow(["รับงานช้ากว่ากำหนด (งาน)", report.late]);

  section("ความเร่งด่วน", ["ระดับ", "จำนวนงาน", "สัดส่วน (%)"]);
  for (const p of PRIORITY_ORDER) {
    const v = report.priority[p] ?? 0;
    sum.addRow([
      priorityLabel[p],
      v,
      report.total ? Math.round((v / report.total) * 100) : 0,
    ]);
  }

  section("อุปกรณ์", ["อุปกรณ์", "จำนวนงาน", "สัดส่วน (%)"]);
  for (const e of EQUIPMENT_ORDER) {
    const v = report.equipment[e] ?? 0;
    sum.addRow([
      equipmentLabel[e],
      v,
      report.total ? Math.round((v / report.total) * 100) : 0,
    ]);
  }

  section("หน่วยที่ส่งงานมากที่สุด (8 อันดับ)", ["หน่วย", "จำนวนงาน"]);
  for (const u of report.byUnit) sum.addRow([safe(u.label), u.value]);

  section("จุดส่งที่ถูกใช้มากที่สุด (8 อันดับ)", ["จุดส่ง", "จำนวนงาน"]);
  for (const d of report.byDest) sum.addRow([safe(d.label), d.value]);

  // ===== ชีต 2: รายวัน =====
  const daily = wb.addWorksheet("รายวัน");
  daily.columns = [
    { header: "วันที่", key: "date", width: 16 },
    { header: "จำนวนงาน", key: "count", width: 14 },
  ];
  for (const d of report.perDay) daily.addRow({ date: d.date, count: d.value });

  // ===== ชีต 3: รายการงาน (ไม่มี HN และหมายเหตุ) =====
  const list = wb.addWorksheet("รายการงาน");
  list.columns = [
    { header: "เลขที่ใบงาน", key: "job_no", width: 14 },
    { header: "วันที่ส่ง", key: "date", width: 12 },
    { header: "เวลาส่ง", key: "time", width: 10 },
    { header: "หน่วยที่ส่ง", key: "unit", width: 22 },
    { header: "จุดส่ง", key: "dest", width: 22 },
    { header: "ความเร่งด่วน", key: "priority", width: 14 },
    { header: "อุปกรณ์", key: "equipment", width: 22 },
    { header: "สถานะ", key: "status", width: 16 },
    { header: "พนักงานเปล", key: "porter", width: 22 },
    { header: "เวลารับงาน", key: "accepted", width: 12 },
    { header: "เวลารับผู้ป่วย", key: "picked", width: 14 },
    { header: "เวลาจบงาน", key: "completed", width: 12 },
    { header: "รอรับงาน (นาที)", key: "wait", width: 16 },
    { header: "เวลารวม (นาที)", key: "total", width: 16 },
  ];

  for (const j of rows) {
    list.addRow({
      job_no: j.job_no,
      date: bangkokDateOf(j.created_at),
      time: formatTime(j.created_at),
      unit: safe(j.creator?.full_name || j.from_loc?.name),
      dest: safe(j.to_loc?.name),
      priority: priorityLabel[j.priority] ?? j.priority,
      equipment: equipmentLabel[j.equipment] ?? j.equipment,
      status: statusLabel[j.status] ?? j.status,
      porter: safe(j.assignee?.full_name),
      accepted: j.accepted_at ? formatTime(j.accepted_at) : "",
      picked: j.picked_up_at ? formatTime(j.picked_up_at) : "",
      completed: j.completed_at ? formatTime(j.completed_at) : "",
      wait: mins(j.created_at, j.accepted_at) ?? "",
      total:
        j.status === "completed" ? (mins(j.created_at, j.completed_at) ?? "") : "",
    });
  }

  const head = list.getRow(1);
  head.font = { bold: true, color: { argb: "FFFFFFFF" } };
  head.fill = headerFill;
  list.views = [{ state: "frozen", ySplit: 1 }];
  list.autoFilter = { from: "A1", to: "N1" };

  const dailyHead = daily.getRow(1);
  dailyHead.font = { bold: true, color: { argb: "FFFFFFFF" } };
  dailyHead.fill = headerFill;

  const buffer = await wb.xlsx.writeBuffer();

  return new Response(new Uint8Array(buffer), {
    headers: {
      "Content-Type":
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename="transfer-rider_${from}_${to}.xlsx"`,
      "Cache-Control": "no-store",
    },
  });
}