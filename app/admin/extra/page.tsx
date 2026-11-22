import Link from "next/link";
import { ChevronLeft, ChevronRight, Plus, Search } from "lucide-react";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import Segmented from "@/components/Segmented";
import { requireAdminPage } from "@/lib/admin-guard";
import { EXTRA_SELECT, fetchExtraTypes, type ExtraTask } from "@/lib/extra";
import {
  todayBangkok,
  isDateStr,
  addDays,
  bangkokDayStartISO,
  formatDayLabel,
} from "@/lib/dates";
import ExtraAdminList, { type ExtraAdminRow } from "./ExtraAdminList";

const PAGE_SIZE = 50;
const MAX_IDS = 500;
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

type Params = Record<string, string | string[] | undefined>;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const rowInput =
  "min-w-0 flex-1 bg-transparent text-right text-sm font-medium text-navy-900 outline-none";

export default async function AdminExtraPage({
  searchParams,
}: {
  searchParams: Promise<Params>;
}) {
  const { supabase } = await requireAdminPage();
  const sp = await searchParams;
  const today = todayBangkok();

  let from = isDateStr(one(sp.from)) ? (one(sp.from) as string) : addDays(today, -29);
  let to = isDateStr(one(sp.to)) ? (one(sp.to) as string) : today;
  if (from > to) [from, to] = [to, from];

  const typeParam = one(sp.type) ?? "all";
  const types = await fetchExtraTypes(supabase, false);
  const type = types.some((t) => t.value === typeParam) ? typeParam : "all";
  const porterParam = one(sp.porter) ?? "";
  const porter = UUID_RE.test(porterParam) ? porterParam : "";
  const pageNum = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);
  const offset = (pageNum - 1) * PAGE_SIZE;

  const startISO = bangkokDayStartISO(from);
  const endISO = bangkokDayStartISO(addDays(to, 1));

  let q = supabase
    .from("porter_tasks")
    .select(EXTRA_SELECT, { count: "exact" })
    .is("deleted_at", null)
    .gte("started_at", startISO)
    .lt("started_at", endISO);
  if (type !== "all") q = q.eq("task_type", type);
  if (porter) q = q.eq("porter_id", porter);

  const { data, count, error } = await q
    .order("started_at", { ascending: false })
    .range(offset, offset + PAGE_SIZE - 1);
  if (error) console.error("load admin extra error:", error);

  let idq = supabase
    .from("porter_tasks")
    .select("id")
    .is("deleted_at", null)
    .gte("started_at", startISO)
    .lt("started_at", endISO);
  if (type !== "all") idq = idq.eq("task_type", type);
  if (porter) idq = idq.eq("porter_id", porter);
  const { data: idRows } = await idq
    .order("started_at", { ascending: false })
    .limit(MAX_IDS);
  const allIds = (idRows ?? []).map((r) => r.id as string);

  const { data: porters } = await supabase
    .from("profiles")
    .select("id, full_name")
    .eq("role", "porter")
    .order("full_name");

  const tasks = (data ?? []) as unknown as ExtraTask[];
  const total = count ?? 0;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));

  const rows: ExtraAdminRow[] = tasks.map((t) => ({
    id: t.id,
    task_no: t.task_no,
    label: t.type?.label ?? t.task_type,
    category: t.category,
    patient_ref: t.patient_ref,
    porter: t.porter?.full_name ?? null,
    started_at: t.started_at,
    ended_at: t.ended_at,
    status: t.status,
  }));

  function href(opts: { f?: string; t?: string; page?: number }) {
    const p = new URLSearchParams();
    p.set("from", opts.f ?? from);
    p.set("to", opts.t ?? to);
    if (type !== "all") p.set("type", type);
    if (porter) p.set("porter", porter);
    if (opts.page && opts.page > 1) p.set("page", String(opts.page));
    return `/admin/extra?${p.toString()}`;
  }

  const quick = [
    { label: "วันนี้", f: today, t: today },
    { label: "7 วัน", f: addDays(today, -6), t: today },
    { label: "30 วัน", f: addDays(today, -29), t: today },
  ];

  const listKey = `${from}|${to}|${type}|${porter}|${pageNum}`;

  return (
    <PageShell
      eyebrow="จัดการระบบ"
      title="จัดการงานเสริม"
      headerExtra={<BackLink href="/admin" label="กลับเมนูจัดการระบบ" />}
    >
      <div className="space-y-4 px-4 pt-5">
        <Link
          href="/admin/extra/new"
          className="tint-ios-blue ios-press enter flex items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold"
        >
          <Plus size={20} />
          เพิ่มรายการงานเสริม
        </Link>

        <Link
          href="/admin/extra/types"
          className="ios-card ios-press enter flex items-center justify-between rounded-2xl px-4 py-3.5 text-sm font-semibold text-navy-700"
        >
          จัดการประเภทงานเสริม (เพิ่ม/แก้ไข/ลบ เช่น ถูพื้น)
          <ChevronRight size={18} className="shrink-0 text-navy-500/60" />
        </Link>

        <div className="enter" style={{ animationDelay: "60ms" }}>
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
          action="/admin/extra"
          className="enter space-y-3"
          style={{ animationDelay: "100ms" }}
        >
          <div className="ios-group">
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ตั้งแต่วันที่</span>
              <input type="date" name="from" defaultValue={from} max={today} className={rowInput} />
            </label>
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">ถึงวันที่</span>
              <input type="date" name="to" defaultValue={to} max={today} className={rowInput} />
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
            <label className="ios-row plain">
              <span className="w-24 shrink-0 text-sm text-navy-700">พนักงานเปล</span>
              <select name="porter" defaultValue={porter} className={rowInput}>
                <option value="">ทุกคน</option>
                {(porters ?? []).map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.full_name?.trim() || "ไม่ระบุชื่อ"}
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
              href="/admin/extra"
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
            ไม่พบงานเสริมตามตัวกรองนี้
          </p>
        ) : (
          <ExtraAdminList key={listKey} rows={rows} allIds={allIds} total={total} />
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