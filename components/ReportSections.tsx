import { BarChart, HBarList, Donut } from "@/components/charts";
import { ShiftCards, PorterTable } from "@/components/compare";
import type { Report } from "@/lib/report";
import { priorityLabel, equipmentLabel } from "@/lib/jobs";
import { formatDuration } from "@/lib/dates";

const PRIORITY_ORDER = ["emergency", "urgent", "normal", "general"];
const PRIORITY_HEX: Record<string, string> = {
  emergency: "#ef4444",
  urgent: "#fcd34d",
  normal: "#10b981",
  general: "#cbd5e1",
};
const EQUIPMENT_ORDER = [
  "stretcher",
  "oxygen_stretcher",
  "wheelchair",
  "oxygen_wheelchair",
];
const EQUIPMENT_COLOR: Record<string, string> = {
  stretcher: "bg-navy-700",
  oxygen_stretcher: "bg-tiffany-500",
  wheelchair: "bg-navy-500",
  oxygen_wheelchair: "bg-tiffany-400",
};

// สีจางของช่องตัวเลขสรุป (ตระกูลเดียวกับ 4 ช่องหน้าโฮม)
const TONE = {
  sky: "border-sky-200/80 bg-sky-100/85 text-sky-900",
  emerald: "border-emerald-200/80 bg-emerald-100/85 text-emerald-900",
  slate: "border-slate-200/80 bg-slate-100/90 text-slate-700",
  amber: "border-amber-200/80 bg-amber-100/85 text-amber-900",
  indigo: "border-indigo-200/80 bg-indigo-100/85 text-indigo-900",
  violet: "border-violet-200/80 bg-violet-100/85 text-violet-900",
  teal: "border-teal-200/80 bg-teal-100/85 text-teal-900",
  rose: "border-rose-200/80 bg-rose-100/85 text-rose-900",
};

const fmt = (minutes: number | null) =>
  minutes === null ? "-" : formatDuration(minutes * 60000);

const pct = (part: number, whole: number) =>
  whole > 0 ? `${Math.round((part / whole) * 100)}%` : "-";

function Section({
  title,
  children,
  delay = 0,
}: {
  title: string;
  children: React.ReactNode;
  delay?: number;
}) {
  return (
    <section
      className="enter ios-card break-inside-avoid p-4"
      style={{ animationDelay: `${delay}ms` }}
    >
      <h2 className="mb-3 text-sm font-semibold text-navy-900">{title}</h2>
      {children}
    </section>
  );
}

export default function ReportSections({
  report,
  showPorters = false,
}: {
  report: Report;
  showPorters?: boolean;
}) {
  const r = report;

  if (r.total === 0) {
    return (
      <p className="enter ios-card mx-4 mt-4 p-6 text-center text-navy-500">
        ไม่มีงานในช่วงวันที่นี้
      </p>
    );
  }

  const kpis = [
    { label: "สั่งทั้งหมด", value: String(r.total), sub: `${r.days} วัน`, tone: TONE.sky },
    { label: "สำเร็จแล้ว", value: String(r.completed), sub: `${pct(r.completed, r.total)} ของทั้งหมด`, tone: TONE.emerald },
    { label: "ยกเลิก", value: String(r.cancelled), sub: `${pct(r.cancelled, r.total)} ของทั้งหมด`, tone: TONE.slate },
    { label: "ยังไม่สำเร็จ", value: String(r.unfinished), sub: "ยังไม่จบและไม่ถูกยกเลิก", tone: TONE.amber },
    {
      label: "รอรับงานเฉลี่ย",
      value: fmt(r.accept.mean),
      sub: `มัธยฐาน ${fmt(r.accept.median)} · ${r.accept.count} งาน`,
      tone: TONE.indigo,
    },
    {
      label: "เวลาทั้งงานเฉลี่ย",
      value: fmt(r.totalTime.mean),
      sub: `มัธยฐาน ${fmt(r.totalTime.median)} · ${r.totalTime.count} งาน`,
      tone: TONE.violet,
    },
    {
      label: "รับงานทันเวลา",
      value: r.onTimeRate === null ? "-" : `${r.onTimeRate}%`,
      sub: `ทัน ${r.onTime} · ช้า ${r.late}`,
      tone: TONE.teal,
    },
    {
      label: "รับงานช้ากว่ากำหนด",
      value: String(r.late),
      sub: "รวมงานที่ยังไม่มีคนรับและเลยกำหนด",
      tone: r.late > 0 ? TONE.rose : TONE.slate,
    },
  ];

  const monthly = r.granularity === "month";
  const series = monthly ? r.perMonth : r.perDay;
  const maxPerDay = Math.max(...series.map((d) => d.value));
  const peak = r.perHour.reduce((a, b) => (b.value > a.value ? b : a));

  return (
    <div className="mt-4 space-y-3 px-4">
      <div className="grid grid-cols-2 gap-3">
        {kpis.map((k, i) => (
          <div
            key={k.label}
            className={`enter break-inside-avoid rounded-3xl border p-4 ${k.tone}`}
            style={{ animationDelay: `${i * 50}ms` }}
          >
            <p className="text-xs opacity-80">{k.label}</p>
            <p className="mt-1 text-2xl font-bold leading-tight">{k.value}</p>
            <p className="mt-1 text-[11px] opacity-70">{k.sub}</p>
          </div>
        ))}
      </div>

      <Section
        title={monthly ? "จำนวนงานรายเดือน" : "จำนวนงานรายวัน"}
        delay={420}
      >
        <BarChart
          data={series}
          labelEvery={Math.max(1, Math.ceil(series.length / 8))}
          color="bg-navy-700"
          unit="งาน"
        />
        <p className="mt-2 text-xs text-navy-500">
          สูงสุด {maxPerDay} งาน/{monthly ? "เดือน" : "วัน"}
        </p>
      </Section>

      <Section title="ช่วงเวลาที่มีงานเข้ามาก (รายชั่วโมง ที่ส่งงาน)" delay={480}>
        <BarChart data={r.perHour} labelEvery={3} color="bg-tiffany-500" />
        <p className="mt-2 text-xs text-navy-500">
          ช่วงที่งานเข้ามากสุด: {peak.label}:00 น. ({peak.value} งาน)
        </p>
      </Section>

      <Section title="ยอดรายการแต่ละเวร" delay={540}>
        <ShiftCards shifts={r.shifts} />
      </Section>

      <Section title="สัดส่วนความเร่งด่วน" delay={600}>
        <Donut
          slices={PRIORITY_ORDER.map((p) => ({
            label: priorityLabel[p],
            value: r.priority[p] ?? 0,
            color: PRIORITY_HEX[p],
          }))}
        />
      </Section>

      <Section title="อุปกรณ์ที่ใช้" delay={660}>
        <HBarList
          items={EQUIPMENT_ORDER.map((e) => ({
            label: equipmentLabel[e],
            value: r.equipment[e] ?? 0,
            color: EQUIPMENT_COLOR[e],
          }))}
        />
      </Section>

      <Section
        title={`ยอดรายการแต่ละตึก / หน่วยที่ส่งงาน (${r.unitsAll.length} หน่วย)`}
        delay={720}
      >
        <HBarList
          items={r.unitsAll.map((u) => ({ label: u.label, value: u.total }))}
          color="bg-navy-700"
        />
      </Section>

      {showPorters && (
        <Section title="เปรียบเทียบพนักงานเปล" delay={780}>
          <PorterTable porters={r.porters} />
        </Section>
      )}

      <Section title="จุดส่งที่ถูกใช้มากที่สุด (8 อันดับ)" delay={840}>
        <HBarList items={r.byDest} color="bg-tiffany-500" />
      </Section>
    </div>
  );
}