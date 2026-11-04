import Link from "next/link";
import { redirect } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PrintButton from "@/components/PrintButton";
import ReportSections from "@/components/ReportSections";
import { formatDayLabel } from "@/lib/dates";
import { parseRange, fetchReportJobs, buildReport } from "@/lib/report";
import { parseYear } from "@/lib/report-year";
import YearlySection from "@/components/YearlySection";

type Params = Record<string, string | string[] | undefined>;

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const { from, to } = parseRange(sp);
  const year = parseYear(sp);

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

  // ส่งออกได้เฉพาะแอดมินและผู้สั่งงาน
  if (me?.role !== "admin" && me?.role !== "dispatcher") {
    redirect("/dashboard");
  }

  const { rows, truncated, failed } = await fetchReportJobs(supabase, from, to);
  const report = buildReport(rows, from, to);

  const generated = new Date().toLocaleString("th-TH", {
    timeZone: "Asia/Bangkok",
    dateStyle: "long",
    timeStyle: "short",
  });

  return (
    <main>
      <div className="no-print flex flex-wrap items-center gap-2 px-4 pt-4">
        <Link
          href={`/dashboard?from=${from}&to=${to}`}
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
        <p className="mt-1 text-sm text-navy-700">
          ช่วงวันที่{" "}
          {from === to
            ? formatDayLabel(from)
            : `${formatDayLabel(from)} – ${formatDayLabel(to)}`}
        </p>
        <p className="text-xs text-navy-500">
          จัดทำเมื่อ {generated}
          {me?.full_name ? ` โดย ${me.full_name}` : ""}
        </p>
      </header>

      {truncated && (
        <p className="mx-4 mt-3 rounded-2xl border border-amber-300 px-4 py-3 text-xs text-amber-700">
          ข้อมูลมากเกิน 20,000 งาน รายงานนี้แสดงเฉพาะส่วนแรก
        </p>
      )}

      {failed ? (
        <p className="mx-4 mt-3 text-sm text-rose-600">
          โหลดข้อมูลไม่สำเร็จ กรุณารีเฟรชหน้านี้
        </p>
      ) : (
        <ReportSections report={report} showPorters />
      )}

      <YearlySection year={year} from={from} to={to} base="/dashboard/report" />

      <p className="mt-6 px-5 text-center text-[11px] text-navy-500">
        รายงานนี้ไม่มี HN และข้อมูลระบุตัวผู้ป่วย
      </p>
    </main>
  );
}