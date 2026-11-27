import Link from "next/link";
import { redirect } from "next/navigation";
import { Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import Segmented from "@/components/Segmented";
import HistoryTabs from "@/components/HistoryTabs";
import ExtraTaskCard from "@/components/ExtraTaskCard";
import { EXTRA_SELECT, fetchExtraTypes, type ExtraTask } from "@/lib/extra";
import {
  todayBangkok,
  isDateStr,
  addDays,
  bangkokDayStartISO,
  bangkokDateOf,
  formatDayLabel,
} from "@/lib/dates";

const LIMIT = 200;

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const rowInput =
  "min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-navy-900 outline-none";

export default async function ExtraHistoryPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const today = todayBangkok();

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = me?.role ?? null;
  if (role !== "porter" && role !== "admin") redirect("/history");

  // ---- ตัวกรอง ----
  const rawFrom = one(sp.from);
  const rawTo = one(sp.to);
  let from = isDateStr(rawFrom) ? rawFrom : addDays(today, -6);
  let to = isDateStr(rawTo) ? rawTo : today;
  if (from > to) [from, to] = [to, from];

  const typeParam = one(sp.type) ?? "all";
  const types = await fetchExtraTypes(supabase, false);
  const labelOf: Record<string, string> = Object.fromEntries(
    types.map((t) => [t.value, t.label])
  );
  const type = types.some((t) => t.value === typeParam) ? typeParam : "all";
  const saved = one(sp.saved) === "1";

  let q = supabase
    .from("porter_tasks")
    .select(EXTRA_SELECT, { count: "exact" })
    .is("deleted_at", null)
    .gte("started_at", bangkokDayStartISO(from))
    .lt("started_at", bangkokDayStartISO(addDays(to, 1)));

  if (type !== "all") q = q.eq("task_type", type);
  if (role === "porter") q = q.eq("porter_id", user.id);

  const { data, count, error } = await q
    .order("started_at", { ascending: false })
    .limit(LIMIT);

  if (error) console.error("load extra history error:", error);

  const tasks = (data ?? []) as unknown as ExtraTask[];
  const total = count ?? 0;

  // จัดกลุ่มตามวัน
  const groups: { day: string; tasks: ExtraTask[] }[] = [];
  for (const t of tasks) {
    const day = bangkokDateOf(t.started_at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.tasks.push(t);
    else groups.push({ day, tasks: [t] });
  }

  // สรุปจำนวนตามประเภท
  const counts = new Map<string, number>();
  for (const t of tasks) counts.set(t.task_type, (counts.get(t.task_type) ?? 0) + 1);

  function href(f: string, t: string) {
    const p = new URLSearchParams();
    p.set("from", f);
    p.set("to", t);
    if (type !== "all") p.set("type", type);
    return `/history/extra?${p.toString()}`;
  }

  const quick = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  return (
    <PageShell eyebrow="Transfer Rider" title="ประวัติงานเสริม">
      <div className="space-y-4 px-4 pt-5">
        <HistoryTabs active="extra" />

        {saved && (
          <p className="enter rounded-2xl bg-tiffany-100/80 px-4 py-3 text-sm font-medium text-tiffany-600">
            บันทึกงานเสริมแล้ว
          </p>
        )}

        <div className="enter" style={{ animationDelay: "60ms" }}>
          <Segmented
            items={quick.map((r) => ({
              label: r.label,
              href: href(r.f, r.t),
              active: from === r.f && to === r.t,
            }))}
          />
        </div>

        <form
          method="get"
          action="/history/extra"
          className="enter space-y-3"
          style={{ animationDelay: "100ms" }}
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
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">รายการ</span>
              <select name="type" defaultValue={type} className={rowInput}>
                <option value="all">ทุกรายการ</option>
                {types.map((t) => (
                  <option key={t.value} value={t.value}>
                    {t.label}
                  </option>
                ))}
              </select>
            </label>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <button
              type="submit"
              className="tint-ink ios-press flex items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-semibold"
            >
              <Search size={16} />
              ค้นหา
            </button>
            <Link
              href="/history/extra"
              className="ios-card ios-press flex items-center justify-center rounded-2xl py-3 text-sm font-semibold text-navy-700"
            >
              ล้างตัวกรอง
            </Link>
          </div>
        </form>

        <div className="px-1">
          <p className="text-xs text-navy-500">
            พบ {total} รายการ ·{" "}
            {from === to
              ? formatDayLabel(from)
              : `${formatDayLabel(from)} – ${formatDayLabel(to)}`}
            {total > LIMIT ? ` (แสดง ${LIMIT} รายการล่าสุด)` : ""}
          </p>
          {counts.size > 0 && (
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {[...counts.entries()].map(([k, v]) => (
                <span
                  key={k}
                  className="rounded-full bg-white/80 px-2.5 py-1 text-[11px] font-semibold text-navy-700 shadow-sm"
                >
                  {labelOf[k] ?? k} {v}
                </span>
              ))}
            </div>
          )}
        </div>

        {error && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดประวัติไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {tasks.length === 0 && !error && (
          <p className="enter ios-card p-6 text-center text-navy-500">
            ไม่พบงานเสริมตามตัวกรองนี้
          </p>
        )}

        {groups.map((g, gi) => (
          <section key={g.day}>
            <h3 className="sticky top-2 z-10 mb-2 inline-block rounded-full bg-white/75 px-3 py-1 text-xs font-semibold text-navy-700 shadow-sm backdrop-blur-md">
              {formatDayLabel(g.day)} · {g.tasks.length} รายการ
            </h3>
            <ul className="space-y-3">
              {g.tasks.map((t, i) => (
                <ExtraTaskCard
                  key={t.id}
                  task={t}
                  showPorter
                  canAct={role === "porter" && t.porter_id === user.id}
                  delay={100 + (gi * 3 + i) * 50}
                />
              ))}
            </ul>
          </section>
        ))}
      </div>
    </PageShell>
  );
}