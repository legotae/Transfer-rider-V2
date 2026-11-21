import ExcelJS from "exceljs";
import { createClient } from "@/lib/supabase/server";
import {
  resolveScope,
  loadReport,
  buildReport,
  scopeLabels,
} from "@/lib/report";
import {
  statusLabel,
  priorityLabel,
  equipmentLabel,
  formatTime,
} from "@/lib/jobs";
import { bangkokDateOf } from "@/lib/dates";
import { fetchExtraRows, buildExtraReport } from "@/lib/report-extra";
import { extraLabel } from "@/lib/extra";
import { parseYear, fetchYearData, MONTHS_FULL } from "@/lib/report-year";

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

const styleHead = (ws: ExcelJS.Worksheet) => {
  const row = ws.getRow(1);
  row.font = { bold: true, color: { argb: "FFFFFFFF" } };
  row.fill = headerFill;
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const params = Object.fromEntries(url.searchParams.entries());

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

  const role = me?.role ?? null;
  if (role !== "admin" && role !== "dispatcher" && role !== "porter") {
    return new Response("Forbidden", { status: 403 });
  }

  const scope = await resolveScope(supabase, params, role);
  const year = parseYear(params);

  const { rows, truncated, failed } = await loadReport(
    supabase,
    scope,
    role,
    user.id
  );
  if (failed) return new Response("โหลดข้อมูลไม่สำเร็จ", { status: 500 });

  const report = buildReport(rows, scope.from, scope.to);
  const extraFetched = await fetchExtraRows(supabase, scope, role, user.id);
  const extraReport = buildExtraReport(extraFetched.rows);
  const labels = await scopeLabels(supabase, scope, role);
  const hasFilters = role === "admin" && Object.keys(scope.filters).length > 0;
  const { from, to } = scope;

  const wb = new ExcelJS.Workbook();
  wb.creator = "Transfer Rider";
  wb.created = new Date();

  // ===== ชีต 1: สรุป =====
  const sum = wb.addWorksheet("สรุป");
  sum.columns = [{ width: 38 }, { width: 18 }, { width: 18 }];

  sum.addRow(["รายงานสรุปงานเปล Transfer Rider"]).font = { bold: true, size: 14 };
  sum.addRow([`ช่วงวันที่ ${from} ถึง ${to}`]);
  for (const l of labels) sum.addRow([`ตัวกรอง: ${l}`]);
  sum.addRow([
    `จัดทำเมื่อ ${new Date().toLocaleString("th-TH", { timeZone: "Asia/Bangkok" })}`,
  ]);
  sum.addRow(["ไฟล์นี้ไม่มี HN และหมายเหตุของใบงาน"]);
  if (truncated) sum.addRow(["หมายเหตุ: ข้อมูลเกิน 50,000 งาน แสดงเฉพาะส่วนแรก"]);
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

  // ===== ชีต 2: รายวัน (ช่วงไม่เกิน 92 วัน) หรือ รายเดือน (ช่วงยาวกว่า) =====
  if (report.granularity === "month") {
    const monthly = wb.addWorksheet("รายเดือน");
    monthly.columns = [
      { header: "เดือน", key: "label", width: 16 },
      { header: "จำนวนงาน", key: "count", width: 14 },
    ];
    for (const m of report.perMonth) {
      monthly.addRow({ label: m.label, count: m.value });
    }
    styleHead(monthly);
  } else {
    const daily = wb.addWorksheet("รายวัน");
    daily.columns = [
      { header: "วันที่", key: "date", width: 16 },
      { header: "จำนวนงาน", key: "count", width: 14 },
    ];
    for (const d of report.perDay) daily.addRow({ date: d.date, count: d.value });
    styleHead(daily);
  }

  // ===== ชีตเพิ่มเติม: ตามตึก / ตามเวร / พนักงานเปล / รายปี =====
  const unitsWs = wb.addWorksheet("ตามตึก");
  unitsWs.columns = [
    { header: "หน่วย/ตึกที่ส่งงาน", key: "name", width: 30 },
    { header: "จำนวนงาน", key: "total", width: 14 },
    { header: "สำเร็จ", key: "done", width: 12 },
    { header: "ยกเลิก", key: "cancelled", width: 12 },
    { header: "สัดส่วน (%)", key: "share", width: 14 },
  ];
  for (const u of report.unitsAll) {
    unitsWs.addRow({
      name: safe(u.label),
      total: u.total,
      done: u.completed,
      cancelled: u.cancelled,
      share: report.total ? Math.round((u.total / report.total) * 100) : 0,
    });
  }
  styleHead(unitsWs);

  const shiftWs = wb.addWorksheet("ตามเวร");
  shiftWs.columns = [
    { header: "เวร", key: "name", width: 12 },
    { header: "ช่วงเวลา", key: "range", width: 16 },
    { header: "จำนวนงาน", key: "total", width: 14 },
    { header: "สำเร็จ", key: "done", width: 12 },
    { header: "สัดส่วน (%)", key: "share", width: 14 },
    { header: "รอรับงานเฉลี่ย (นาที)", key: "wait", width: 22 },
  ];
  for (const s of report.shifts) {
    shiftWs.addRow({
      name: `เวร${s.label}`,
      range: s.range,
      total: s.total,
      done: s.completed,
      share: report.total ? Math.round((s.total / report.total) * 100) : 0,
      wait: round1(s.acceptMean),
    });
  }
  styleHead(shiftWs);

  const porterWs = wb.addWorksheet("พนักงานเปล");
  porterWs.columns = [
    { header: "พนักงานเปล", key: "name", width: 26 },
    { header: "งานที่รับ", key: "accepted", width: 12 },
    { header: "สำเร็จ", key: "done", width: 12 },
    { header: "รอรับงานเฉลี่ย (นาที)", key: "wait", width: 22 },
    { header: "ปฏิบัติงานเฉลี่ย (นาที)", key: "handling", width: 24 },
  ];
  for (const p of report.porters) {
    porterWs.addRow({
      name: safe(p.name),
      accepted: p.accepted,
      done: p.completed,
      wait: round1(p.accept),
      handling: round1(p.handling),
    });
  }
  styleHead(porterWs);

  // ชีตรายปีเป็นยอดทั้งโรงพยาบาล: ไม่ใส่ในไฟล์ของพนักงานเปล และไฟล์ที่มีตัวกรอง
  if (role !== "porter" && !hasFilters) {
    const yearData = await fetchYearData(supabase, year);
    if (!yearData.failed) {
      const ys = wb.addWorksheet("รายปี");
      ys.columns = [{ width: 22 }, { width: 14 }, { width: 14 }, { width: 14 }];

      ys.addRow([`รายเดือน พ.ศ. ${year + 543} (ค.ศ. ${year})`]).font = { bold: true };
      const mh = ys.addRow(["เดือน", "จำนวนงาน", "สำเร็จ", "ยกเลิก"]);
      mh.font = { bold: true, color: { argb: "FFFFFFFF" } };
      mh.fill = headerFill;
      for (const m of yearData.months) {
        ys.addRow([MONTHS_FULL[m.mo - 1], m.total, m.completed, m.cancelled]);
      }
      ys.addRow([
        "รวมทั้งปี",
        yearData.months.reduce((s, m) => s + m.total, 0),
        yearData.months.reduce((s, m) => s + m.completed, 0),
        yearData.months.reduce((s, m) => s + m.cancelled, 0),
      ]).font = { bold: true };

      ys.addRow([]);
      ys.addRow(["สรุปรายปี (ทุกปี)"]).font = { bold: true };
      const yh = ys.addRow(["ปี (พ.ศ.)", "จำนวนงาน", "สำเร็จ", "ยกเลิก"]);
      yh.font = { bold: true, color: { argb: "FFFFFFFF" } };
      yh.fill = headerFill;
      for (const y of yearData.years) {
        ys.addRow([y.yr + 543, y.total, y.completed, y.cancelled]);
      }
    }
  }

  // ===== ชีตสุดท้าย: รายการงาน (ไม่มี HN และหมายเหตุ) =====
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

  styleHead(list);
  list.views = [{ state: "frozen", ySplit: 1 }];
  list.autoFilter = { from: "A1", to: "N1" };

    // ===== งานเสริมของพนักงานเปล (ไม่มี HN) =====
  if (!extraFetched.failed) {
    const ex = wb.addWorksheet("งานเสริม");
    ex.columns = [{ width: 30 }, { width: 14 }, { width: 20 }, { width: 20 }];

    ex.addRow(["สรุปงานเสริมของพนักงานเปล (ไม่มี HN)"]).font = { bold: true, size: 13 };
    if (role === "admin" && scope.filters.unitId) {
      ex.addRow(["หมายเหตุ: ตัวกรองตึก/หน่วยไม่ใช้กับงานเสริม"]);
    }
    if (extraFetched.truncated) {
      ex.addRow(["หมายเหตุ: ข้อมูลเกิน 50,000 รายการ แสดงเฉพาะส่วนแรก"]);
    }
    ex.addRow([]);

    const exSection = (title: string, cols: string[]) => {
      ex.addRow([]);
      ex.addRow([title]).font = { bold: true };
      const h = ex.addRow(cols);
      h.font = { bold: true, color: { argb: "FFFFFFFF" } };
      h.fill = headerFill;
    };

    exSection("ภาพรวม", ["ตัวชี้วัด", "ค่า"]);
    ex.addRow(["งานเสริมทั้งหมด", extraReport.total]);
    ex.addRow(["บันทึกทันที", extraReport.instant]);
    ex.addRow(["จับเวลา", extraReport.timed]);
    ex.addRow(["กำลังทำอยู่", extraReport.running]);

    exSection("แยกตามรายการ", [
      "รายการ",
      "จำนวน",
      "เวลาเฉลี่ย (นาที)",
      "เวลามัธยฐาน (นาที)",
    ]);
    for (const t of extraReport.byType) {
      ex.addRow([
        t.label,
        t.count,
        t.category === "timed" ? round1(t.avg) : "-",
        t.category === "timed" ? round1(t.median) : "-",
      ]);
    }

    exSection("แยกตามเวร", ["เวร", "ช่วงเวลา", "จำนวน"]);
    for (const s of extraReport.shifts) {
      ex.addRow([`เวร${s.label}`, s.range, s.total]);
    }

    if (role !== "porter") {
      exSection("แยกตามพนักงานเปล", [
        "พนักงานเปล",
        "จำนวน",
        "งานจับเวลา",
        "เวลาเฉลี่ย (นาที)",
      ]);
      for (const p of extraReport.porters) {
        ex.addRow([safe(p.name), p.total, p.timed, round1(p.avg)]);
      }
    }

    const exList = wb.addWorksheet("รายการงานเสริม");
    exList.columns = [
      { header: "เลขที่", key: "no", width: 12 },
      { header: "วันที่", key: "date", width: 12 },
      { header: "เวลาเริ่ม/บันทึก", key: "start", width: 16 },
      { header: "เวลาจบ", key: "end", width: 12 },
      { header: "รายการ", key: "type", width: 24 },
      { header: "ประเภท", key: "cat", width: 14 },
      { header: "พนักงานเปล", key: "porter", width: 24 },
      { header: "สถานะ", key: "status", width: 14 },
      { header: "ใช้เวลา (นาที)", key: "mins", width: 16 },
      { header: "เวร", key: "shift", width: 10 },
    ];

    const shiftName: Record<string, string> = {
      morning: "เช้า",
      afternoon: "บ่าย",
      night: "ดึก",
    };

    for (const r of extraFetched.rows) {
      exList.addRow({
        no: r.task_no,
        date: bangkokDateOf(r.started_at),
        start: formatTime(r.started_at),
        end: r.ended_at && r.category === "timed" ? formatTime(r.ended_at) : "",
        type: extraLabel[r.task_type] ?? r.task_type,
        cat: r.category === "timed" ? "จับเวลา" : "บันทึกทันที",
        porter: safe(r.porter?.full_name),
        status:
          r.status === "running"
            ? "กำลังทำ"
            : r.category === "timed"
              ? "จบงานแล้ว"
              : "บันทึกแล้ว",
        mins:
          r.category === "timed" && r.ended_at
            ? (mins(r.started_at, r.ended_at) ?? "")
            : "",
        shift: r.shift ? (shiftName[r.shift] ?? "") : "",
      });
    }

    styleHead(exList);
    exList.views = [{ state: "frozen", ySplit: 1 }];
    exList.autoFilter = { from: "A1", to: "J1" };
  }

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