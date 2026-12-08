import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import AppBar from "@/components/AppBar";
import JobCard from "@/components/JobCard";
import type { HistoryEvent } from "@/components/JobDetailsSheet";
import ExtraTaskCard from "@/components/ExtraTaskCard";
import BusyExtraCard from "@/components/BusyExtraCard";
import type { BoardExtra } from "@/components/BoardExtraCard";
import LiveRefresh from "@/components/LiveRefresh";
import ScrollShell from "@/components/ScrollShell";
import {
  type Job,
  JOB_SELECT,
  ACTIVE_STATUSES,
  PRIORITY_WEIGHT,
  startOfTodayBangkok,
  computeStats,
} from "@/lib/jobs";
import { EXTRA_SELECT, type ExtraTask } from "@/lib/extra";

// เรียงตามความเร่งด่วนก่อน แล้วงานที่รอนานสุดขึ้นก่อน
function byPriorityThenAge(a: Job, b: Job) {
  const w = (PRIORITY_WEIGHT[a.priority] ?? 9) - (PRIORITY_WEIGHT[b.priority] ?? 9);
  return w !== 0 ? w : Date.parse(a.created_at) - Date.parse(b.created_at);
}

export default async function Home() {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: me } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user!.id)
    .single();

  const role = me?.role ?? null;
  const isPorter = role === "porter";

  // 4 ยอดนับเฉพาะวันนี้ / รายการด้านล่างแสดงงานที่ยังไม่จบทั้งหมด (รวมงานค้างจากวันก่อน)
  const [today, active, extra, busy] = await Promise.all([
    supabase
      .from("transfer_jobs")
      .select(JOB_SELECT)
      .is("deleted_at", null)
      .gte("created_at", startOfTodayBangkok()),
    supabase
      .from("transfer_jobs")
      .select(JOB_SELECT)
      .is("deleted_at", null)
      .in("status", ACTIVE_STATUSES)
      .order("created_at", { ascending: true })
      .limit(200),
    // งานเสริมที่กำลังทำของพนักงานเปลคนนี้
    isPorter
      ? supabase
        .from("porter_tasks")
        .select(EXTRA_SELECT)
        .eq("porter_id", user!.id)
        .eq("status", "running")
        .is("deleted_at", null)
        .order("started_at", { ascending: true })
      : Promise.resolve(null),
    // พนักงานเปลที่ติดงานเสริมแบบจับเวลาอยู่ (ให้ผู้สั่งงานและแอดมินเห็น ไม่มี HN)
    role === "dispatcher" || role === "admin"
      ? supabase.rpc("board_running_extras")
      : Promise.resolve(null),
  ]);

  if (today.error) console.error("load today jobs error:", today.error);
  if (active.error) console.error("load active jobs error:", active.error);
  if (extra?.error) console.error("load running extra tasks error:", extra.error);
  if (busy?.error) console.error("load busy extras error:", busy.error);

  const stats = computeStats((today.data ?? []) as unknown as Job[]);
  const activeJobs = (active.data ?? []) as unknown as Job[];
  const extraRunning = (extra?.data ?? []) as unknown as ExtraTask[];
  const busyExtras = (busy?.data ?? []) as unknown as BoardExtra[];

  const waiting = activeJobs.filter((j) => j.status === "pending").sort(byPriorityThenAge);
  const working = activeJobs.filter((j) => j.status !== "pending").sort(byPriorityThenAge);
  const eventsByJob = new Map<string, HistoryEvent[]>();

  if (activeJobs.length > 0) {
    const { data: history, error: historyError } = await supabase
      .from("job_status_history")
      .select("job_id, status, changed_at, changer:profiles!changed_by(full_name)")
      .in(
        "job_id",
        activeJobs.map((job) => job.id)
      )
      .order("changed_at", { ascending: true });

    if (historyError) console.error("load active job history error:", historyError);

    for (const event of (history ?? []) as unknown as {
      job_id: string;
      status: string;
      changed_at: string;
      changer: { full_name: string } | null;
    }[]) {
      const jobEvents = eventsByJob.get(event.job_id) ?? [];
      jobEvents.push({
        status: event.status,
        changed_at: event.changed_at,
        by: event.changer?.full_name ?? null,
      });
      eventsByJob.set(event.job_id, jobEvents);
    }
  }

  const failed = !!(today.error || active.error);
  const nothing = activeJobs.length === 0 && extraRunning.length === 0;

  return (
    <main data-scroll-page className="flex h-dvh flex-col">
      <LiveRefresh />

      <ScrollShell
        header={<AppBar name={me?.full_name ?? ""} role={role} stats={stats} />}
      >
        <div className="space-y-6 px-4 pt-5">
          {failed && (
            <p className="ios-card px-4 py-3 text-sm text-rose-600">
              โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
            </p>
          )}

          {!failed && nothing && (
            <div className="enter ios-card flex flex-col items-center px-6 py-10 text-center">
              <span className="flex h-14 w-14 items-center justify-center rounded-full bg-tiffany-100 text-tiffany-600">
                <CheckCircle2 size={30} />
              </span>
              <p className="mt-3 text-lg font-semibold">ไม่มีงานค้าง</p>
              <p className="mt-1 text-sm text-navy-500">
                ตอนนี้ไม่มีงานที่รอรับหรือกำลังดำเนินการ
              </p>
              <Link
                href="/history"
                className="mt-4 text-sm font-semibold text-tiffany-600"
              >
                ดูประวัติงาน ›
              </Link>
            </div>
          )}

          {busyExtras.length > 0 && (
            <section>
              <div className="mb-2 px-1">
                <h2 className="text-lg font-bold text-navy-900">
                  พนักงานเปลติดงานเสริมอยู่
                  <span className="ml-2 text-sm font-semibold text-navy-500">
                    {busyExtras.length}
                  </span>
                </h2>
                <p className="text-xs text-navy-500">
                  อาจรับงานใหม่ได้ช้ากว่าปกติ
                </p>
              </div>
              <ul className="space-y-2">
                {busyExtras.map((t, i) => (
                  <BusyExtraCard key={t.id} task={t} delay={150 + i * 50} />
                ))}
              </ul>
            </section>
          )}

          {extraRunning.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-lg font-bold text-navy-900">
                  งานเสริมที่กำลังทำ
                  <span className="ml-2 text-sm font-semibold text-navy-500">
                    {extraRunning.length}
                  </span>
                </h2>
                <Link
                  href="/history/extra"
                  className="text-sm font-semibold text-tiffany-600"
                >
                  ประวัติ ›
                </Link>
              </div>
              <ul className="space-y-3">
                {extraRunning.map((t, i) => (
                  <ExtraTaskCard
                    key={t.id}
                    task={t}
                    canAct
                    delay={200 + i * 60}
                  />
                ))}
              </ul>
            </section>
          )}

          {waiting.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-lg font-bold text-navy-900">
                  รอรับงาน
                  <span className="ml-2 text-sm font-semibold text-navy-500">
                    {waiting.length}
                  </span>
                </h2>
                <Link href="/history" className="text-sm font-semibold text-tiffany-600">
                  ประวัติ ›
                </Link>
              </div>
              <ul className="space-y-3">
                {waiting.map((j, i) => (
                  <JobCard
                    key={j.id}
                    job={j}
                    role={role}
                    userId={user?.id}
                    events={eventsByJob.get(j.id) ?? []}
                    delay={200 + (extraRunning.length + i) * 60}
                  />
                ))}
              </ul>
            </section>
          )}

          {working.length > 0 && (
            <section>
              <div className="mb-2 flex items-center justify-between px-1">
                <h2 className="text-lg font-bold text-navy-900">
                  กำลังดำเนินการ
                  <span className="ml-2 text-sm font-semibold text-navy-500">
                    {working.length}
                  </span>
                </h2>
                {waiting.length === 0 && (
                  <Link
                    href="/history"
                    className="text-sm font-semibold text-tiffany-600"
                  >
                    ประวัติ ›
                  </Link>
                )}
              </div>
              <ul className="space-y-3">
                {working.map((j, i) => (
                  <JobCard
                    key={j.id}
                    job={j}
                    role={role}
                    userId={user?.id}
                    events={eventsByJob.get(j.id) ?? []}
                    delay={200 + (extraRunning.length + waiting.length + i) * 60}
                  />
                ))}
              </ul>
            </section>
          )}
        </div>
      </ScrollShell>
    </main>
  );
}