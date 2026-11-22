import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PrintButton from "@/components/PrintButton";
import ReportSections from "@/components/ReportSections";
import YearlySection from "@/components/YearlySection";
import { formatDayLabel } from "@/lib/dates";
import {
  resolveScope,
  loadReport,
  buildReport,
  scopeLabels,
  scopeParams,
} from "@/lib/report";
import { parseYear } from "@/lib/report-year";
import ExtraSections from "@/components/ExtraSections";
import { fetchExtraRows, buildExtraReport } from "@/lib/report-extra";

type Params = Record<string, string | string[] | undefined>;

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("profiles")
    .select("role, full_name")
    .eq("id", user.id)
    .single();

  const role = me?.role ?? null;
  if (role !== "admin" && role !== "dispatcher" && role !== "porter") {
    redirect("/dashboard");
  }

  const scope = await resolveScope(supabase, sp, role);
  const year = parseYear(sp);

  const { rows, truncated, failed } = await loadReport(
    supabase,
    scope,
    role,
    user.id
  );
  const report = buildReport(rows, scope.from, scope.to);
  const extraFetched = await fetchExtraRows(supabase, scope, role, user.id);
  const extraReport = buildExtraReport(extraFetched.rows, extraFetched.types);
  const labels = await scopeLabels(supabase, scope, role);
  const hasFilters = role === "admin" && Object.keys(scope.filters).length > 0;

  const baseParams = scopeParams(scope, role);
  const query = baseParams.toString();
  const backParams = new URLSearchParams(baseParams);
  backParams.set("year", String(year));

  const periodText =
    scope.mode === "year"
      ? `ปี พ.ศ. ${scope.y + 543}`
      : scope.mode === "all"
        ? `ทั้งหมด · ${formatDayLabel(scope.from)} – ${formatDayLabel(scope.to)}`
        : scope.from === scope.to
          ? formatDayLabel(scope.from)
          : `${formatDayLabel(scope.from)} – ${formatDayLabel(scope.to)}`;

  const generated = new Date().toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    dateStyle: "long",
    timeStyle: "short",
  });

  return (
    <main>
      <div className="no-print flex flex-wrap items-center gap-2 px-4 pt-4">
        <Link
          href={`/dashboard?${backParams.toString()}`}
          className="glass glass-press flex items-center gap-1 rounded-2xl px-4 py-3 text-sm font-semibold text-navy-700"
        >
          <ChevronLeft size={16} />
          กลับแดชบอร์ด
        </Link>
        <PrintButton />
        <p className="w-full text-xs text-navy-500">
          ในหน้าต่างพิมพ์ ให้เลือกปลายทางเป็น &quot;บันทึกเป็น PDF&quot; (Save as PDF)
        </p>
      </div>

      <header className="px-5 pt-5">
        <h1 className="text-xl font-bold text-navy-900">
          รายงานสรุปงานเปล · Transfer Rider
        </h1>
        <p className="mt-1 text-sm text-navy-700">{periodText}</p>
        {labels.length > 0 && (
          <p className="mt-1 text-xs font-medium text-navy-700">
            ตัวกรอง: {labels.join(" · ")}
          </p>
        )}
        <p className="text-xs text-navy-500">
          จัดทำเมื่อ {generated}
          {me?.full_name ? ` โดย ${me.full_name}` : ""}
        </p>
      </header>

      {truncated && (
        <p className="mx-4 mt-3 rounded-2xl border border-amber-300 px-4 py-3 text-xs text-amber-700">
          ข้อมูลมากเกิน 50,000 งาน รายงานนี้แสดงเฉพาะส่วนแรก
        </p>
      )}

      {failed ? (
        <p className="mx-4 mt-3 text-sm text-rose-600">
          โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้
        </p>
      ) : (
        <ReportSections report={report} showPorters={role !== "porter"} />
      )}

      {!extraFetched.failed && (
        <ExtraSections report={extraReport} showPorters={role !== "porter"} />
      )}

      {role !== "porter" && !hasFilters && (
        <YearlySection
          year={year}
          query={query}
          base="/dashboard/report"
        />
      )}

      <p className="mt-6 px-5 text-center text-[11px] text-navy-500">
        รายงานนี้ไม่มี HN และข้อมูลระบุตัวผู้ป่วย
      </p>
    </main>
  );
}