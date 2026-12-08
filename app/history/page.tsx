import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import Segmented from "@/components/Segmented";
import HistoryTabs from "@/components/HistoryTabs";
import HistoryCard from "@/components/HistoryCard";
import type { HistoryEvent } from "@/components/JobDetailsSheet";
import { type Job, JOB_SELECT } from "@/lib/jobs";
import {
  todayBangkok,
  isDateStr,
  addDays,
  bangkokDayStartISO,
  bangkokDateOf,
  formatDayLabel,
} from "@/lib/dates";

const PAGE_SIZE = 30;

// ตัวกรองสถานะ ใช้ชื่อเดียวกับการ์ด 4 ยอดบนหน้าแรก
const STATUS_FILTERS = [
  { value: "all", label: "ทุกสถานะ" },
  { value: "unfinished", label: "ยังไม่เสร็จ" },
  { value: "overdue", label: "รอเกินเวลา" },
  { value: "completed", label: "สำเร็จแล้ว" },
  { value: "cancelled", label: "ยกเลิก" },
];

type Params = Record<string, string | string[] | undefined>;

type RawEvent = {
  job_id: string;
  status: string;
  changed_at: string;
  changer: { full_name: string } | null;
};

const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const rowInput =
  "min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-navy-900 outline-none";

export default async function HistoryPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const sp = await searchParams;
  const today = todayBangkok();

  // ---- อ่านและตรวจค่าตัวกรองจากที่อยู่หน้าเว็บ ----
  const rawFrom = one(sp.from);
  const rawTo = one(sp.to);
  let from = isDateStr(rawFrom) ? rawFrom : addDays(today, -6);
  let to = isDateStr(rawTo) ? rawTo : today;
  if (from > to) [from, to] = [to, from];

  const statusParam = one(sp.status) ?? "all";
  const status = STATUS_FILTERS.some((s) => s.value === statusParam)
    ? statusParam
    : "all";
  const hn = (one(sp.hn) ?? "").replace(/\D/g, "").slice(0, 20);
  const pageNum = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);

  // ---- ผู้ใช้และบทบาท ----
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
  const canMine = role === "dispatcher" || role === "porter";
  const mine = canMine && one(sp.mine) === "1";

  // ---- ดึงรายการงาน ----
  const offset = (pageNum - 1) * PAGE_SIZE;

  let query = supabase
    .from("transfer_jobs")
    .select(JOB_SELECT, { count: "exact" })
    .is("deleted_at", null)
    .gte("created_at", bangkokDayStartISO(from))
    .lt("created_at", bangkokDayStartISO(addDays(to, 1)));

  if (status === "unfinished") {
    query = query.in("status", ["pending", "accepted", "heading", "picked_up"]);
  } else if (status === "overdue") {
    query = query.eq("status", "pending").lt("due_at", new Date().toISOString());
  } else if (status === "completed" || status === "cancelled") {
    query = query.eq("status", status);
  }

  if (hn) query = query.ilike("patient_ref", `%${hn}%`);

  if (mine && user) {
    query =
      role === "dispatcher"
        ? query.eq("created_by", user.id)
        : query.eq("assigned_to", user.id);
  }

  const { data, count, error } = await query
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  if (error) console.error("load history error:", error);

  const jobs = (data ?? []) as unknown as Job[];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  // ---- ดึงไทม์ไลน์ของงานที่แสดงในหน้านี้ ----
  const eventsByJob = new Map<string, HistoryEvent[]>();
  if (jobs.length > 0) {
    const { data: ev, error: evError } = await supabase
      .from("job_status_history")
      .select("job_id, status, changed_at, changer:profiles!changed_by(full_name)")
      .in(
        "job_id",
        jobs.map((j) => j.id)
      )
      .order("changed_at", { ascending: true });

    if (evError) console.error("load history events error:", evError);

    for (const e of (ev ?? []) as unknown as RawEvent[]) {
      const list = eventsByJob.get(e.job_id) ?? [];
      list.push({
        status: e.status,
        changed_at: e.changed_at,
        by: e.changer?.full_name ?? null,
      });
      eventsByJob.set(e.job_id, list);
    }
  }

  // ---- จัดกลุ่มตามวัน ----
  const groups: { day: string; jobs: Job[] }[] = [];
  for (const j of jobs) {
    const day = bangkokDateOf(j.created_at);
    const last = groups[groups.length - 1];
    if (last && last.day === day) last.jobs.push(j);
    else groups.push({ day, jobs: [j] });
  }

  // ---- ลิงก์ (คงตัวกรองไว้ตอนเปลี่ยนหน้า) ----
  function href(opts: { f?: string; t?: string; page?: number }) {
    const p = new URLSearchParams();
    p.set("from", opts.f ?? from);
    p.set("to", opts.t ?? to);
    if (status !== "all") p.set("status", status);
    if (hn) p.set("hn", hn);
    if (mine) p.set("mine", "1");
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    return `/history?${p.toString()}`;
  }

  const quickRanges = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  return (
    <PageShell eyebrow="Transfer Rider" title="ประวัติการทำงาน">
      <div className="space-y-4 px-4 pt-5">
        {(role === "porter" || role === "admin") && <HistoryTabs active="jobs" />}
        <div className="enter">
          <Segmented
            items={quickRanges.map((r) => ({
              label: r.label,
              href: href({ f: r.f, t: r.t }),
              active: from === r.f && to === r.t,
            }))}
          />
        </div>

        {/* ตัวกรอง (ส่งแบบ GET ที่อยู่หน้าเว็บจึงแชร์/บุ๊กมาร์กได้) */}
        <form
          method="get"
          action="/history"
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
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">สถานะ</span>
              <select name="status" defaultValue={status} className={rowInput}>
                {STATUS_FILTERS.map((s) => (
                  <option key={s.value} value={s.value}>
                    {s.label}
                  </option>
                ))}
              </select>
            </label>
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ค้นหา HN</span>
              <input
                type="text"
                name="hn"
                inputMode="numeric"
                defaultValue={hn}
                placeholder="บางส่วนก็ได้"
                className={rowInput}
              />
            </label>
            {canMine && (
              <label className="ios-row plain">
                <span className="flex-1 text-sm text-navy-700">
                  {role === "dispatcher"
                    ? "เฉพาะงานที่หน่วยของฉันส่ง"
                    : "เฉพาะงานที่ฉันรับ"}
                </span>
                <span className="ios-toggle">
                  <input type="checkbox" name="mine" value="1" defaultChecked={mine} />
                  <span className="ios-toggle-track" />
                </span>
              </label>
            )}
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
              href="/history"
              className="ios-card ios-press flex items-center justify-center rounded-2xl py-3 text-sm font-semibold text-navy-700"
            >
              ล้างตัวกรอง
            </Link>
          </div>
        </form>

        <p className="px-1 text-xs text-navy-500">
          พบ {total} รายการ ·{" "}
          {from === to
            ? formatDayLabel(from)
            : `${formatDayLabel(from)} – ${formatDayLabel(to)}`}
        </p>

        {error && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดประวัติไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {jobs.length === 0 && !error && (
          <p className="enter ios-card p-6 text-center text-navy-500">
            ไม่พบงานตามตัวกรองนี้
          </p>
        )}

        {groups.map((g, gi) => (
          <section key={g.day}>
            {/* หัวข้อวันที่ ติดอยู่ด้านบนตอนเลื่อน (แบบรายการของ iPhone) */}
            <h3 className="sticky top-2 z-10 mb-2 inline-block rounded-full bg-white/75 px-3 py-1 text-xs font-semibold text-navy-700 shadow-sm backdrop-blur-md">
              {formatDayLabel(g.day)} · {g.jobs.length} งาน
            </h3>
            <ul className="space-y-3">
              {g.jobs.map((j, i) => (
                <HistoryCard
                  key={j.id}
                  job={j}
                  events={eventsByJob.get(j.id) ?? []}
                  delay={100 + (gi * 3 + i) * 50}
                />
              ))}
            </ul>
          </section>
        ))}

        {totalPages > 1 && (
          <nav className="flex items-center justify-between gap-3 pt-2">
            {pageNum > 1 ? (
              <Link
                href={href({ page: pageNum - 1 })}
                className="ios-card ios-press flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-navy-700"
              >
                <ChevronLeft size={16} />
                ก่อนหน้า
              </Link>
            ) : (
              <span className="w-24" />
            )}

            <span className="text-xs text-navy-500">
              หน้า {pageNum} / {totalPages}
            </span>

            {pageNum < totalPages ? (
              <Link
                href={href({ page: pageNum + 1 })}
                className="ios-card ios-press flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-navy-700"
              >
                ถัดไป
                <ChevronRight size={16} />
              </Link>
            ) : (
              <span className="w-24" />
            )}
          </nav>
        )}
      </div>
    </PageShell>
  );
}