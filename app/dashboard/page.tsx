import Link from "next/link";
import { FileSpreadsheet, FileText } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import LiveRefresh from "@/components/LiveRefresh";
import ReportFilters from "@/components/ReportFilters";
import ReportSections from "@/components/ReportSections";
import YearlySection from "@/components/YearlySection";
import type { SearchOption } from "@/components/SearchSelect";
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

type Prof = {
  id: string;
  full_name: string | null;
  role: string;
  is_active: boolean;
};

export default async function DashboardPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;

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
  const isAdmin = role === "admin";
  const canExport = role === "admin" || role === "dispatcher" || role === "porter";
  const showPorters = role === "admin" || role === "dispatcher";

  const scope = await resolveScope(supabase, sp, role);
  const year = parseYear(sp);

  const { rows, truncated, failed } = await loadReport(
    supabase,
    scope,
    role,
    user!.id
  );
  const report = buildReport(rows, scope.from, scope.to);
  const extraFetched = await fetchExtraRows(supabase, scope, role, user!.id);
  const extraReport = buildExtraReport(extraFetched.rows, extraFetched.types);
  const labels = await scopeLabels(supabase, scope, role);
  const hasFilters = isAdmin && Object.keys(scope.filters).length > 0;

  // รายชื่อสำหรับตัวกรองของแอดมิน
  let units: SearchOption[] = [];
  let porters: SearchOption[] = [];
  let years: number[] = [Number(scope.today.slice(0, 4))];

  if (isAdmin) {
    const [profRes, yearRes] = await Promise.all([
      supabase
        .from("profiles")
        .select("id, full_name, role, is_active")
        .in("role", ["dispatcher", "admin", "porter"])
        .order("full_name"),
      supabase.rpc("report_yearly"),
    ]);

    const nameOf = (p: Prof) =>
      `${p.full_name?.trim() || "ไม่ระบุชื่อ"}${p.role === "admin" ? " (แอดมิน)" : ""}${p.is_active ? "" : " (ปิดใช้งาน)"
      }`;

    const profs = (profRes.data ?? []) as Prof[];
    units = profs
      .filter((p) => p.role === "dispatcher" || p.role === "admin")
      .map((p) => ({ value: p.id, label: nameOf(p) }));
    porters = profs
      .filter((p) => p.role === "porter" || p.role === "admin")
      .map((p) => ({ value: p.id, label: nameOf(p) }));

    const ys = new Set<number>(years);
    for (const r of (yearRes.data ?? []) as { yr: number | string }[]) {
      ys.add(Number(r.yr));
    }
    years = [...ys].sort((a, b) => b - a);
  }

  // ลิงก์ส่งออก (คงตัวกรองทั้งหมด) และพารามิเตอร์สำหรับเปลี่ยนปีในส่วนยอดรายปี
  const baseParams = scopeParams(scope, role);
  const query = baseParams.toString();
  const exportParams = new URLSearchParams(baseParams);
  exportParams.set("year", String(year));
  const exportQs = exportParams.toString();

  const periodText =
    scope.mode === "year"
      ? `ปี พ.ศ. ${scope.y + 543}`
      : scope.mode === "all"
        ? `ทั้งหมด · ${formatDayLabel(scope.from)} – ${formatDayLabel(scope.to)}`
        : scope.from === scope.to
          ? formatDayLabel(scope.from)
          : `${formatDayLabel(scope.from)} – ${formatDayLabel(scope.to)}`;

  return (
    <PageShell eyebrow="Transfer Rider" title="แดชบอร์ด">
      <LiveRefresh />

      <div className="space-y-4 px-4 pt-5">
        <ReportFilters
          basePath="/dashboard"
          today={scope.today}
          isAdmin={isAdmin}
          years={years}
          units={units}
          porters={porters}
          cur={{
            mode: scope.mode,
            from: scope.from,
            to: scope.to,
            y: scope.y,
            shift: scope.filters.shift ?? "all",
            unit: scope.filters.unitId ?? "",
            porter: scope.filters.porterId ?? "",
            year,
          }}
        />

        <div className="px-1">
          <p className="text-xs text-navy-500">{periodText}</p>
          {labels.length > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {labels.map((l) => (
                <span
                  key={l}
                  className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-navy-700 shadow-sm"
                >
                  {l}
                </span>
              ))}
            </div>
          )}
        </div>

        {canExport && (
          <div
            className="enter grid grid-cols-2 gap-2"
            style={{ animationDelay: "140ms" }}
          >
            <a
              href={`/api/export/excel?${exportQs}`}
              className="tint-sky ios-press flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
            >
              <FileSpreadsheet size={18} />
              ส่งออก Excel
            </a>
            <Link
              href={`/dashboard/report?${exportQs}`}
              className="tint-ink ios-press flex items-center justify-center gap-2 rounded-2xl py-3 text-sm font-semibold"
            >
              <FileText size={18} />
              ส่งออก PDF
            </Link>
          </div>
        )}

        {role === "porter" && (
          <p className="px-1 text-xs text-navy-500">
            ไฟล์ส่งออกจะรวมเฉพาะงานที่คุณรับ
          </p>
        )}

        {scope.clamped && (
          <p className="ios-card px-4 py-3 text-xs text-navy-700">
            เลือกช่วงวันที่ยาวเกินไป ระบบปรับให้เหลือไม่เกิน 92 วันล่าสุดของช่วงที่เลือก
            (ถ้าต้องการดูทั้งปีหรือทั้งหมด ใช้แท็บ &quot;รายปี&quot; หรือ &quot;ทั้งหมด&quot;)
          </p>
        )}

        {truncated && (
          <p className="ios-card px-4 py-3 text-xs text-amber-700">
            ข้อมูลมากเกิน 50,000 งาน แสดงเฉพาะส่วนแรก กรุณากรองให้แคบลง (เช่น เลือกปีหรือเวร)
          </p>
        )}

        {failed && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}
      </div>

      {!failed && <ReportSections report={report} showPorters={showPorters} />}

      {!extraFetched.failed && (
        <ExtraSections
          report={extraReport}
          showPorters={showPorters}
          note={
            isAdmin && scope.filters.unitId
              ? "ตัวกรองตึก/หน่วยไม่ใช้กับงานเสริม (งานเสริมไม่ผูกกับตึก)"
              : undefined
          }
        />
      )}

      <YearlySection
        year={year}
        query={query}
        base="/dashboard"
        note={
          hasFilters
            ? "ยอดรายปีนี้เป็นของทั้งโรงพยาบาล ไม่ผูกกับตัวกรองด้านบน"
            : undefined
        }
      />
    </PageShell>
  );
}