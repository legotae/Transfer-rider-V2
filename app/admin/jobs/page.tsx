import Link from "next/link";
import { ChevronLeft, ChevronRight, Search } from "lucide-react";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import Segmented from "@/components/Segmented";
import { requireAdminPage } from "@/lib/admin-guard";
import { type Job, JOB_SELECT } from "@/lib/jobs";
import {
  todayBangkok,
  isDateStr,
  addDays,
  bangkokDayStartISO,
  formatDayLabel,
} from "@/lib/dates";
import FinishedJobsList, { type FinishedRow } from "./FinishedJobsList";

const PAGE_SIZE = 50;
const MAX_IDS = 500;

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const STATUS_FILTERS = [
  { value: "all", label: "สำเร็จและยกเลิก" },
  { value: "completed", label: "สำเร็จแล้ว" },
  { value: "cancelled", label: "ยกเลิก" },
];

const rowInput =
  "min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-navy-900 outline-none";

export default async function AdminJobsPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { supabase } = await requireAdminPage();
  const sp = await searchParams;
  const today = todayBangkok();

  // ---- อ่านและตรวจค่าตัวกรอง ----
  const rawFrom = one(sp.from);
  const rawTo = one(sp.to);
  let from = isDateStr(rawFrom) ? rawFrom : addDays(today, -29);
  let to = isDateStr(rawTo) ? rawTo : today;
  if (from > to) [from, to] = [to, from];

  const statusParam = one(sp.status) ?? "all";
  const status = STATUS_FILTERS.some((s) => s.value === statusParam)
    ? statusParam
    : "all";
  const hn = (one(sp.hn) ?? "").replace(/\D/g, "").slice(0, 20);
  const pageNum = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);
  const offset = (pageNum - 1) * PAGE_SIZE;

  const statuses =
    status === "completed"
      ? ["completed"]
      : status === "cancelled"
        ? ["cancelled"]
        : ["completed", "cancelled"];

  const startISO = bangkokDayStartISO(from);
  const endISO = bangkokDayStartISO(addDays(to, 1));

  // ---- รายการหน้านี้ ----
  let q = supabase
    .from("transfer_jobs")
    .select(JOB_SELECT, { count: "exact" })
    .is("deleted_at", null)
    .in("status", statuses)
    .gte("created_at", startISO)
    .lt("created_at", endISO);
  if (hn) q = q.ilike("patient_ref", `%${hn}%`);

  const { data, count, error } = await q
    .order("created_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);

  if (error) console.error("load finished jobs error:", error);

  // ---- รหัสทั้งหมดที่ตรงตัวกรอง (สำหรับ "เลือกทั้งหมด") ----
  let idq = supabase
    .from("transfer_jobs")
    .select("id")
    .is("deleted_at", null)
    .in("status", statuses)
    .gte("created_at", startISO)
    .lt("created_at", endISO);
  if (hn) idq = idq.ilike("patient_ref", `%${hn}%`);

  const { data: idRows } = await idq
    .order("created_at", { ascending: false })
    .limit(MAX_IDS);
  const allIds = (idRows ?? []).map((r) => r.id as string);

  const jobs = (data ?? []) as unknown as Job[];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const rows: FinishedRow[] = jobs.map((j) => ({
    id: j.id,
    job_no: j.job_no,
    status: j.status,
    priority: j.priority,
    patient_ref: j.patient_ref,
    created_at: j.created_at,
    completed_at: j.completed_at,
    unit: j.from_loc?.name ?? j.creator?.full_name ?? "-",
    dest: j.to_loc?.name ?? "-",
    porter: j.assignee?.full_name ?? null,
  }));

  function href(opts: { f?: string; t?: string; page?: number }) {
    const p = new URLSearchParams();
    p.set("from", opts.f ?? from);
    p.set("to", opts.t ?? to);
    if (status !== "all") p.set("status", status);
    if (hn) p.set("hn", hn);
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    return `/admin/jobs?${p.toString()}`;
  }

  const quick = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  // รีเซ็ตการเลือกทุกครั้งที่เปลี่ยนตัวกรองหรือหน้า
  const listKey = `${from}|${to}|${status}|${hn}|${pageNum}`;

  return (
    <PageShell
      eyebrow="จัดการระบบ"
      title="งานที่จบแล้ว"
      headerExtra={<BackLink href="/admin" label="กลับเมนูจัดการระบบ" />}
    >
      <div className="space-y-4 px-4 pt-5">
        <div className="enter">
          <Segmented
            items={quick.map((r) => ({
              label: r.label,
              href: href({ f: r.f, t: r.t }),
              active: from === r.f && to === r.t,
            }))}
          />
        </div>

        <form
          method="get"
          action="/admin/jobs"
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
              href="/admin/jobs"
              className="ios-card ios-press flex items-center justify-center rounded-2xl py-3 text-sm font-semibold text-navy-700"
            >
              ล้างตัวกรอง
            </Link>
          </div>
        </form>

        <p className="px-1 text-xs text-navy-500">
          พบ {total} รายการ · {formatDayLabel(from)}
          {from === to ? "" : ` – ${formatDayLabel(to)}`}
        </p>

        {error && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {rows.length === 0 && !error ? (
          <p className="enter ios-card p-6 text-center text-navy-500">
            ไม่พบงานที่จบแล้วตามตัวกรองนี้
          </p>
        ) : (
          <FinishedJobsList
            key={listKey}
            rows={rows}
            allIds={allIds}
            total={total}
          />
        )}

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