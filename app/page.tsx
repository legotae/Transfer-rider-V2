import Link from "next/link";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import AppBar from "@/components/AppBar";
import JobCard from "@/components/JobCard";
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

  // 4 ยอดนับเฉพาะวันนี้ / รายการด้านล่างแสดงงานที่ยังไม่จบทั้งหมด (รวมงานค้างจากวันก่อน)
  const [today, active] = await Promise.all([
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
  ]);

  if (today.error) console.error("load today jobs error:", today.error);
  if (active.error) console.error("load active jobs error:", active.error);

  const stats = computeStats((today.data ?? []) as unknown as Job[]);
  const activeJobs = (active.data ?? []) as unknown as Job[];

  const waiting = activeJobs.filter((j) => j.status === "pending").sort(byPriorityThenAge);
  const working = activeJobs.filter((j) => j.status !== "pending").sort(byPriorityThenAge);

  const failed = !!(today.error || active.error);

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

          {!failed && activeJobs.length === 0 && (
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
                    delay={200 + i * 60}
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
                    delay={200 + (waiting.length + i) * 60}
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