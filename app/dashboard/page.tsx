import Link from "next/link";
import { FileSpreadsheet, FileText, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import GlassHeader from "@/components/GlassHeader";
import LiveRefresh from "@/components/LiveRefresh";
import ReportSections from "@/components/ReportSections";
import { addDays, formatDayLabel } from "@/lib/dates";
import { parseRange, fetchReportJobs, buildReport } from "@/lib/report";
import { parseYear } from "@/lib/report-year";
import YearlySection from "@/components/YearlySection";

type Params = Record<string, string | string[] | undefined>;

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const { from, to, today, clamped } = parseRange(sp);

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user!.id)
    .single();

  const role = me?.role ?? null;
  const canExport = role === "admin" || role === "dispatcher";

  const { rows, truncated, failed } = await fetchReportJobs(supabase, from, to);
  const report = buildReport(rows, from, to);

  const year = parseYear(sp);
  const qs = `from=${from}&to=${to}&year=${year}`;

  const quickRanges = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  const inputClass = "glass-input mt-1 w-full rounded-xl px-3 py-2.5 text-sm";

  return (
    <main>
      <LiveRefresh />
      <GlassHeader eyebrow="Transfer Rider" title="แดชบอร์ด" />

      <div className="enter mt-4 flex gap-2 px-4" style={{ animationDelay: "60ms" }}>
        {quickRanges.map((r) => {
          const active = from === r.f && to === r.t;
          return (
            <Link
              key={r.label}
              href={`/dashboard?from=${r.f}&to=${r.t}`}
              className={`chip-choice rounded-full px-4 py-2 text-sm font-semibold ${
                active ? "glass-navy" : "glass text-navy-700"
              }`}
            >
              {r.label}
            </Link>
          );
        })}
      </div>

      <form
        method="get"
        action="/dashboard"
        className="enter glass mx-4 mt-3 space-y-3 rounded-3xl p-4"
        style={{ animationDelay: "100ms" }}
      >
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs text-navy-500">
            ตั้งแต่วันที่
            <input type="date" name="from" defaultValue={from} max={today} className={inputClass} />
          </label>
          <label className="block text-xs text-navy-500">
            ถึงวันที่
            <input type="date" name="to" defaultValue={to} max={today} className={inputClass} />
          </label>
        </div>
        <button
          type="submit"
          className="glass-navy glass-press glass-sheen flex w-full items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold"
        >
          <Search size={16} />
          ดูช่วงนี้
        </button>
      </form>

      <p className="mt-3 px-5 text-xs text-navy-500">
        {from === to
          ? formatDayLabel(from)
          : `${formatDayLabel(from)} – ${formatDayLabel(to)}`}
      </p>

      {canExport && (
        <div className="enter mt-2 grid grid-cols-2 gap-2 px-4" style={{ animationDelay: "140ms" }}>
          <a
            href={`/api/export/excel?${qs}`}
            className="glass-tiffany glass-press glass-sheen flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
          >
            <FileSpreadsheet size={18} />
            ส่งออก Excel
          </a>
          <Link
            href={`/dashboard/report?${qs}`}
            className="glass-navy glass-press glass-sheen flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
          >
            <FileText size={18} />
            ส่งออก PDF
          </Link>
        </div>
      )}

      {clamped && (
        <p className="glass mx-4 mt-3 rounded-2xl px-4 py-3 text-xs text-navy-700">
          เลือกช่วงวันที่ยาวเกินไป ระบบปรับให้เหลือไม่เกิน 92 วันล่าสุดของช่วงที่เลือก
        </p>
      )}

      {truncated && (
        <p className="glass mx-4 mt-3 rounded-2xl px-4 py-3 text-xs text-amber-700">
          ข้อมูลมากเกิน 20,000 งาน แสดงเฉพาะส่วนแรก กรุณาเลือกช่วงวันที่ให้สั้นลง
        </p>
      )}

      {failed ? (
        <p className="glass mx-4 mt-3 rounded-2xl px-4 py-3 text-sm text-rose-600">
          โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้
        </p>
      ) : (
        <>
          <ReportSections report={report} showPorters={canExport} />
          <YearlySection year={year} from={from} to={to} base="/dashboard" />
        </>
      )}
    </main>
  );
}