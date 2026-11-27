import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { BarChart, HBarList } from "@/components/charts";
import {
  fetchYearData,
  currentYearBangkok,
  MONTHS_SHORT,
} from "@/lib/report-year";

export default async function YearlySection({
  year,
  query,
  base,
  note,
}: {
  year: number;
  query: string; // พารามิเตอร์อื่นของหน้านี้ (ไม่รวม year) เพื่อให้เปลี่ยนปีแล้วตัวกรองไม่หาย
  base: string;
  note?: string;
}) {
  const supabase = await createClient();
  const { months, years, failed } = await fetchYearData(supabase, year);

  const current = currentYearBangkok();
  const chips = [...new Set<number>([current, year, ...years.map((y) => y.yr)])].sort(
    (a, b) => b - a
  );

  const yearTotal = months.reduce((s, m) => s + m.total, 0);
  const yearDone = months.reduce((s, m) => s + m.completed, 0);
  const yearCancelled = months.reduce((s, m) => s + m.cancelled, 0);

  return (
    <div className="mt-3 px-4">
      <section
        className="enter ios-card break-inside-avoid p-4"
        style={{ animationDelay: "900ms" }}
      >
        <h2 className="mb-1 text-sm font-semibold">ยอดรายปี</h2>
        {note && <p className="mb-3 text-[11px] text-navy-500">{note}</p>}

        <div className="no-print mb-3 mt-2 flex flex-wrap gap-2">
          {chips.map((y) => (
            <Link
              key={y}
              href={`${base}?${query ? `${query}&` : ""}year=${y}`}
              className={`chip-choice rounded-full px-3 py-1.5 text-xs font-semibold ${
                y === year ? "glass-navy" : "glass text-navy-700"
              }`}
            >
              พ.ศ. {y + 543}
            </Link>
          ))}
        </div>

        {failed ? (
          <p className="text-sm text-rose-600">
            โหลดยอดรายปีไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        ) : (
          <>
            <p className="mb-2 text-xs text-navy-500">
              พ.ศ. {year + 543} (ค.ศ. {year}) แยกรายเดือน
            </p>

            <div className="mb-3 grid grid-cols-3 gap-2">
              <div className="rounded-2xl bg-navy-100/90 p-3 text-navy-700">
                <p className="text-[10px] opacity-80">ทั้งปี</p>
                <p className="text-xl font-bold leading-tight">{yearTotal}</p>
              </div>
              <div className="rounded-2xl bg-tiffany-100/80 p-3 text-tiffany-600">
                <p className="text-[10px] opacity-80">สำเร็จ</p>
                <p className="text-xl font-bold leading-tight">{yearDone}</p>
              </div>
              <div className="rounded-2xl bg-white/70 p-3 text-navy-500">
                <p className="text-[10px] opacity-80">ยกเลิก</p>
                <p className="text-xl font-bold leading-tight">{yearCancelled}</p>
              </div>
            </div>

            <BarChart
              data={months.map((m) => ({
                label: MONTHS_SHORT[m.mo - 1],
                value: m.total,
              }))}
              color="bg-navy-700"
              unit="งาน"
            />

            <h3 className="mb-2 mt-5 text-sm font-semibold">เปรียบเทียบทุกปี</h3>
            <HBarList
              items={years.map((y) => ({
                label: `พ.ศ. ${y.yr + 543}`,
                value: y.total,
              }))}
              color="bg-tiffany-500"
            />
            {years.length <= 1 && (
              <p className="mt-2 text-[11px] text-navy-500">
                ตอนนี้มีข้อมูลปีเดียว เมื่อใช้งานข้ามปีจะเห็นการเปรียบเทียบเพิ่มขึ้น
              </p>
            )}
          </>
        )}
      </section>
    </div>
  );
}