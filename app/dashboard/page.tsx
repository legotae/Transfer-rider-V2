import Link from "next/link";
import { FileSpreadsheet, FileText, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import Segmented from "@/components/Segmented";
import LiveRefresh from "@/components/LiveRefresh";
import ReportSections from "@/components/ReportSections";
import YearlySection from "@/components/YearlySection";
import { addDays, formatDayLabel } from "@/lib/dates";
import { parseRange, fetchReportJobs, buildReport } from "@/lib/report";
import { parseYear } from "@/lib/report-year";

type Params = Record<string, string | string[] | undefined>;

const rowInput =
  "min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-navy-900 outline-none";

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const { from, to, today, clamped } = parseRange(sp);
  const year = parseYear(sp);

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

  const qs = `from=${from}&to=${to}&year=${year}`;

  const quickRanges = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  return (
    <PageShell eyebrow="Transfer Rider" title="แดชบอร์ด">
      <LiveRefresh />

      <div className="space-y-4 px-4 pt-5">
        <div className="enter">
          <Segmented
            items={quickRanges.map((r) => ({
              label: r.label,
              href: `/dashboard?from=${r.f}&to=${r.t}`,
              active: from === r.f && to === r.t,
            }))}
          />
        </div>

        <form
          method="get"
          action="/dashboard"
          className="enter space-y-3"
          style={{ animationDelay: "80ms" }}
        >
          <div className="ios-group">
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ตั้งแต่วันที่</span>
              <input
                type="date"
                name="from"
                defaultValue={from}
                max={today}
                className={rowInput}
              />
            </label>
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ถึงวันที่</span>
              <input
                type="date"
                name="to"
                defaultValue={to}
                max={today}
                className={rowInput}
              />
            </label>
          </div>

          <button
            type="submit"
            className="tint-ink ios-press flex w-full items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-semibold"
          >
            <Search size={16} />
            ดูช่วงนี้
          </button>
        </form>

        <p className="px-1 text-xs text-navy-500">
          {from === to
            ? formatDayLabel(from)
            : `${formatDayLabel(from)} – ${formatDayLabel(to)}`}
        </p>

        {canExport && (
          <div
            className="enter grid grid-cols-2 gap-2"
            style={{ animationDelay: "140ms" }}
          >
            <a
              href={`/api/export/excel?${qs}`}
              className="tint-sky ios-press flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
            >
              <FileSpreadsheet size={18} />
              ส่งออก Excel
            </a>
            <Link
              href={`/dashboard/report?${qs}`}
              className="tint-ink ios-press flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
            >
              <FileText size={18} />
              ส่งออก PDF
            </Link>
          </div>
        )}

        {clamped && (
          <p className="ios-card px-4 py-3 text-xs text-navy-700">
            เลือกช่วงวันที่ยาวเกินไป ระบบปรับให้เหลือไม่เกิน 92 วันล่าสุดของช่วงที่เลือก
          </p>
        )}

        {truncated && (
          <p className="ios-card px-4 py-3 text-xs text-amber-700">
            ข้อมูลมากเกิน 20,000 งาน แสดงเฉพาะส่วนแรก กรุณาเลือกช่วงวันที่ให้สั้นลง
          </p>
        )}

        {failed && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}
      </div>

      {!failed && <ReportSections report={report} showPorters={canExport} />}

      <YearlySection year={year} from={from} to={to} base="/dashboard" />
    </PageShell>
  );
}