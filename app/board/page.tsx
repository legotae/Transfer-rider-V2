import { redirect } from "next/navigation";
import { CheckCircle2 } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import LiveRefresh from "@/components/LiveRefresh";
import BoardRefresh from "@/components/BoardRefresh";
import BoardClock from "@/components/BoardClock";
import BoardControls from "@/components/BoardControls";
import BoardCard from "@/components/BoardCard";
import BoardExtraCard, { type BoardExtra } from "@/components/BoardExtraCard";
import {
  type Job,
  JOB_SELECT,
  ACTIVE_STATUSES,
  PRIORITY_WEIGHT,
} from "@/lib/jobs";

const HOSPITAL = "โรงพยาบาลสมเด็จพระยุพราชหล่มเก่า";

function byPriorityThenAge(a: Job, b: Job) {
  const w = (PRIORITY_WEIGHT[a.priority] ?? 9) - (PRIORITY_WEIGHT[b.priority] ?? 9);
  return w !== 0 ? w : Date.parse(a.created_at) - Date.parse(b.created_at);
}

export default async function BoardPage() {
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

  // เฉพาะพนักงานเปลและแอดมิน
  if (me?.role !== "porter" && me?.role !== "admin") redirect("/");

  const [jobsRes, extraRes] = await Promise.all([
    supabase
      .from("transfer_jobs")
      .select(JOB_SELECT)
      .is("deleted_at", null)
      .in("status", ACTIVE_STATUSES)
      .order("created_at", { ascending: true })
      .limit(100),
    // งานเสริมแบบจับเวลาที่กำลังทำของทุกคน (ไม่มี HN)
    supabase.rpc("board_running_extras"),
  ]);

  if (jobsRes.error) console.error("load board jobs error:", jobsRes.error);
  if (extraRes.error) console.error("load board extras error:", extraRes.error);

  const error = jobsRes.error;
  const jobs = (jobsRes.data ?? []) as unknown as Job[];
  const extras = (extraRes.data ?? []) as unknown as BoardExtra[];

  const waiting = jobs.filter((j) => j.status === "pending").sort(byPriorityThenAge);
  const working = jobs.filter((j) => j.status !== "pending").sort(byPriorityThenAge);

  const nothing = jobs.length === 0 && extras.length === 0;

  return (
    <main
      data-bare-page
      className="login-bg min-h-dvh px-4 pb-10 pt-[max(1rem,env(safe-area-inset-top))] text-white md:px-8"
    >
      <LiveRefresh />
      <BoardRefresh seconds={10} />

      <div className="mx-auto max-w-7xl">
        <header className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="font-brand text-3xl font-extrabold italic tracking-tight">
              Transfer Rider
            </h1>
            <p className="mt-1 text-sm text-white/70">จอประกาศ · {HOSPITAL}</p>
          </div>
          <BoardClock />
        </header>

        <div className="mt-4">
          <BoardControls />
        </div>

        {error && (
          <p className="mt-6 rounded-2xl bg-rose-500/20 px-4 py-3 text-sm text-rose-200">
            โหลดรายการไม่สำเร็จ ระบบจะลองใหม่อัตโนมัติ
          </p>
        )}

        {!error && nothing && (
          <div className="mt-10 flex flex-col items-center rounded-3xl border border-white/15 bg-white/10 px-6 py-16 text-center backdrop-blur-md">
            <CheckCircle2 size={64} className="text-tiffany-300" />
            <p className="mt-4 text-3xl font-bold">ไม่มีงานค้าง</p>
            <p className="mt-1 text-white/70">
              ตอนนี้ไม่มีงานที่รอรับหรือกำลังดำเนินการ
            </p>
          </div>
        )}

        {extras.length > 0 && (
          <section className="mt-6">
            <h2 className="mb-3 flex items-baseline gap-3 text-2xl font-bold">
              งานเสริมที่กำลังทำ
              <span className="rounded-full bg-white/15 px-3 py-0.5 text-lg">
                {extras.length}
              </span>
            </h2>
            <ul className="grid gap-3 lg:grid-cols-2">
              {extras.map((t) => (
                <BoardExtraCard key={t.id} task={t} />
              ))}
            </ul>
          </section>
        )}

        {jobs.length > 0 && (
          <div className="mt-6 grid gap-6 lg:grid-cols-2">
            <section>
              <h2 className="mb-3 flex items-baseline gap-3 text-2xl font-bold">
                รอรับงาน
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-lg">
                  {waiting.length}
                </span>
              </h2>
              {waiting.length === 0 ? (
                <p className="rounded-2xl border border-white/10 px-4 py-6 text-center text-white/60">
                  ไม่มีงานที่รอรับ
                </p>
              ) : (
                <ul className="space-y-3">
                  {waiting.map((j) => (
                    <BoardCard key={j.id} job={j} />
                  ))}
                </ul>
              )}
            </section>

            <section>
              <h2 className="mb-3 flex items-baseline gap-3 text-2xl font-bold">
                กำลังดำเนินการ
                <span className="rounded-full bg-white/15 px-3 py-0.5 text-lg">
                  {working.length}
                </span>
              </h2>
              {working.length === 0 ? (
                <p className="rounded-2xl border border-white/10 px-4 py-6 text-center text-white/60">
                  ไม่มีงานที่กำลังดำเนินการ
                </p>
              ) : (
                <ul className="space-y-3">
                  {working.map((j) => (
                    <BoardCard key={j.id} job={j} />
                  ))}
                </ul>
              )}
            </section>
          </div>
        )}

        <p className="mt-10 text-center text-xs text-white/40">
          จอนี้ไม่แสดง HN ผู้ป่วย · อัปเดตอัตโนมัติ
        </p>
      </div>
    </main>
  );
}