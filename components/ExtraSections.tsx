import { HBarList } from "@/components/charts";
import { formatDuration } from "@/lib/dates";
import type { ExtraReport } from "@/lib/report-extra";

const fmt = (m: number | null) => (m === null ? "-" : formatDuration(m * 60000));

const TONE = {
  sky: "border-sky-200/80 bg-sky-100/85 text-sky-900",
  emerald: "border-emerald-200/80 bg-emerald-100/85 text-emerald-900",
  indigo: "border-indigo-200/80 bg-indigo-100/85 text-indigo-900",
  amber: "border-amber-200/80 bg-amber-100/85 text-amber-900",
};

export default function ExtraSections({
  report: r,
  showPorters = false,
  note,
}: {
  report: ExtraReport;
  showPorters?: boolean;
  note?: string;
}) {
  const timedTypes = r.byType.filter((t) => t.category === "timed" && t.count > 0);

  return (
    <section className="mt-8 space-y-3 px-4">
      <div className="px-1">
        <h2 className="text-lg font-bold text-navy-900">งานเสริมของพนักงานเปล</h2>
        {note && <p className="mt-0.5 text-[11px] text-navy-500">{note}</p>}
      </div>

      {r.total === 0 ? (
        <p className="ios-card p-6 text-center text-sm text-navy-500">
          ไม่มีงานเสริมในช่วงวันที่นี้
        </p>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-3">
            {[
              { label: "งานเสริมทั้งหมด", value: r.total, tone: TONE.sky },
              { label: "บันทึกทันที", value: r.instant, tone: TONE.emerald },
              { label: "จับเวลา", value: r.timed, tone: TONE.indigo },
              { label: "กำลังทำอยู่", value: r.running, tone: TONE.amber },
            ].map((k) => (
              <div
                key={k.label}
                className={`break-inside-avoid rounded-3xl border p-4 ${k.tone}`}
              >
                <p className="text-xs opacity-80">{k.label}</p>
                <p className="mt-1 text-2xl font-bold leading-tight">{k.value}</p>
              </div>
            ))}
          </div>

          <div className="ios-card break-inside-avoid p-4">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">แยกตามรายการ</h3>
            <HBarList
              items={r.byType.map((t) => ({
                label: t.label,
                value: t.count,
                color: t.category === "timed" ? "bg-indigo-500" : "bg-sky-500",
              }))}
            />
          </div>

          {timedTypes.length > 0 && (
            <div className="ios-card break-inside-avoid p-4">
              <h3 className="mb-3 text-sm font-semibold text-navy-900">
                เวลาที่ใช้ของงานจับเวลา (เฉพาะที่จบแล้ว)
              </h3>
              <ul className="divide-y divide-navy-900/6">
                {timedTypes.map((t) => (
                  <li
                    key={t.value}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <span className="font-medium text-navy-900">
                      {t.label}{" "}
                      <span className="text-xs font-normal text-navy-500">
                        {t.count} ครั้ง
                      </span>
                    </span>
                    <span className="text-right text-xs text-navy-700">
                      เฉลี่ย {fmt(t.avg)}
                      <br />
                      มัธยฐาน {fmt(t.median)}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          <div className="ios-card break-inside-avoid p-4">
            <h3 className="mb-3 text-sm font-semibold text-navy-900">
              แยกตามเวร (นับตามเวลาเริ่ม/บันทึก)
            </h3>
            <div className="grid grid-cols-3 gap-2">
              {r.shifts.map((s) => (
                <div
                  key={s.key}
                  className="rounded-2xl bg-white/70 p-3 text-center text-navy-900"
                >
                  <p className="text-xs font-semibold">เวร{s.label}</p>
                  <p className="text-[10px] text-navy-500">{s.range}</p>
                  <p className="mt-1 text-xl font-bold">{s.total}</p>
                </div>
              ))}
            </div>
          </div>

          {showPorters && r.porters.length > 0 && (
            <div className="ios-card break-inside-avoid p-4">
              <h3 className="mb-3 text-sm font-semibold text-navy-900">
                แยกตามพนักงานเปล
              </h3>
              <ul className="divide-y divide-navy-900/6">
                {r.porters.map((p) => (
                  <li
                    key={p.id}
                    className="flex items-center justify-between gap-3 py-2 text-sm"
                  >
                    <span className="min-w-0 truncate font-medium text-navy-900">
                      {p.name}
                    </span>
                    <span className="shrink-0 text-right text-xs text-navy-700">
                      {p.total} รายการ
                      {p.timed > 0 ? ` · จับเวลา ${p.timed} (เฉลี่ย ${fmt(p.avg)})` : ""}
                    </span>
                  </li>
                ))}
              </ul>
            </div>
          )}
        </>
      )}
    </section>
  );
}