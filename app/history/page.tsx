import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import GlassHeader from "@/components/GlassHeader";
import HistoryCard, { type HistoryEvent } from "@/components/HistoryCard";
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
  { value: "unfinished", label: "ยังไม่สำเร็จ" },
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

  const inputClass = "glass-input mt-1 w-full rounded-xl px-3 py-2.5 text-sm";

  return (
    <main>
      <GlassHeader eyebrow="Transfer Rider" title="ประวัติการทำงาน">
        <Link
          href="/"
          className="glass glass-press mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-navy-700"
        >
          <ChevronLeft size={14} />
          ภาพรวมวันนี้
        </Link>
      </GlassHeader>

      {/* ปุ่มลัดช่วงเวลา */}
      <div className="enter mt-4 flex gap-2 px-4" style={{ animationDelay: "60ms" }}>
        {quickRanges.map((r) => {
          const active = from === r.f && to === r.t;
          return (
            <Link
              key={r.label}
              href={href({ f: r.f, t: r.t })}
              className={`chip-choice rounded-full px-4 py-2 text-sm font-semibold ${
                active ? "glass-navy" : "glass text-navy-700"
              }`}
            >
              {r.label}
            </Link>
          );
        })}
      </div>

      {/* ตัวกรอง (ส่งแบบ GET ที่อยู่หน้าเว็บจึงแชร์/บุ๊กมาร์กได้) */}
      <form
        method="get"
        action="/history"
        className="enter glass mx-4 mt-3 space-y-3 rounded-3xl p-4"
        style={{ animationDelay: "100ms" }}
      >
        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs text-navy-500">
            ตั้งแต่วันที่
            <input
              type="date"
              name="from"
              defaultValue={from}
              max={today}
              className={inputClass}
            />
          </label>
          <label className="block text-xs text-navy-500">
            ถึงวันที่
            <input
              type="date"
              name="to"
              defaultValue={to}
              max={today}
              className={inputClass}
            />
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="block text-xs text-navy-500">
            สถานะ
            <select name="status" defaultValue={status} className={inputClass}>
              {STATUS_FILTERS.map((s) => (
                <option key={s.value} value={s.value}>
                  {s.label}
                </option>
              ))}
            </select>
          </label>
          <label className="block text-xs text-navy-500">
            ค้นหา HN
            <input
              type="text"
              name="hn"
              inputMode="numeric"
              defaultValue={hn}
              placeholder="บางส่วนก็ได้"
              className={inputClass}
            />
          </label>
        </div>

        {canMine && (
          <label className="block cursor-pointer">
            <input
              type="checkbox"
              name="mine"
              value="1"
              defaultChecked={mine}
              className="peer sr-only"
            />
            <span className="chip-choice block rounded-xl border border-white/70 bg-white/55 py-2.5 text-center text-sm font-semibold text-navy-700 peer-checked:bg-navy-700 peer-checked:text-white">
              {role === "dispatcher"
                ? "เฉพาะงานที่หน่วยของฉันส่ง"
                : "เฉพาะงานที่ฉันรับ"}
            </span>
          </label>
        )}

        <div className="grid grid-cols-2 gap-2">
          <button
            type="submit"
            className="glass-navy glass-press glass-sheen flex items-center justify-center gap-1.5 rounded-xl py-2.5 text-sm font-semibold"
          >
            <Search size={16} />
            ค้นหา
          </button>
          <Link
            href="/history"
            className="glass glass-press rounded-xl py-2.5 text-center text-sm font-semibold text-navy-700"
          >
            ล้างตัวกรอง
          </Link>
        </div>
      </form>

      <p className="mt-4 px-5 text-xs text-navy-500">
        พบ {total} รายการ ·{" "}
        {from === to
          ? formatDayLabel(from)
          : `${formatDayLabel(from)} – ${formatDayLabel(to)}`}
      </p>

      <section className="mt-2 space-y-5 px-4">
        {error && (
          <p className="glass rounded-2xl px-4 py-3 text-sm text-rose-600">
            โหลดประวัติไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {jobs.length === 0 && !error && (
          <p className="enter glass rounded-3xl p-6 text-center text-navy-500">
            ไม่พบงานตามตัวกรองนี้
          </p>
        )}

        {groups.map((g, gi) => (
          <div key={g.day}>
            <h3 className="mb-2 px-1 text-sm font-semibold text-navy-500">
              {formatDayLabel(g.day)} · {g.jobs.length} งาน
            </h3>
            <ul className="space-y-3">
              {g.jobs.map((j, i) => (
                <HistoryCard
                  key={j.id}
                  job={j}
                  events={eventsByJob.get(j.id) ?? []}
                  delay={140 + (gi * 3 + i) * 50}
                />
              ))}
            </ul>
          </div>
        ))}
      </section>

      {totalPages > 1 && (
        <nav className="mt-6 flex items-center justify-between gap-3 px-4">
          {pageNum > 1 ? (
            <Link
              href={href({ page: pageNum - 1 })}
              className="glass glass-press flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-navy-700"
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
              className="glass glass-press flex items-center gap-1 rounded-full px-4 py-2 text-sm font-semibold text-navy-700"
            >
              ถัดไป
              <ChevronRight size={16} />
            </Link>
          ) : (
            <span className="w-24" />
          )}
        </nav>
      )}
    </main>
  );
}