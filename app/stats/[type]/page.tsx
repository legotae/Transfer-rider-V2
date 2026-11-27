import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import JobCard from "@/components/JobCard";
import LiveRefresh from "@/components/LiveRefresh";
import {
  type Job,
  JOB_SELECT,
  statMeta,
  statusLabel,
  startOfTodayBangkok,
} from "@/lib/jobs";

export default async function StatsDetailPage({
  params,
}: {
  params: Promise<{ type: string }>;
}) {
  const { type } = await params;

  if (!Object.prototype.hasOwnProperty.call(statMeta, type)) notFound();
  const meta = statMeta[type];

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

  const { data, error } = await supabase
    .from("transfer_jobs")
    .select(JOB_SELECT)
    .is("deleted_at", null)
    .gte("created_at", startOfTodayBangkok())
    .order("created_at", { ascending: false });

  if (error) console.error("load stats jobs error:", error);

  const all = (data ?? []) as unknown as Job[];
  const jobs = all.filter(meta.match);

  // สรุปจำนวนตามสถานะ
  const byStatus = Object.keys(statusLabel)
    .map((s) => ({ status: s, count: jobs.filter((j) => j.status === s).length }))
    .filter((x) => x.count > 0);

  return (
    <PageShell
      eyebrow="รายละเอียดวันนี้"
      title={meta.title}
      headerExtra={
        <div className="flex items-center justify-between">
          <BackLink href="/" label="กลับหน้าแรก" />
          <span className="text-sm text-white/80">{jobs.length} รายการ</span>
        </div>
      }
    >
      <LiveRefresh />

      <div className="space-y-4 px-4 pt-5">
        {byStatus.length > 0 && (
          <section className="enter ios-card p-4">
            <p className="mb-2 text-xs text-navy-500">สรุปตามสถานะ</p>
            <div className="flex flex-wrap gap-2">
              {byStatus.map((x) => (
                <span
                  key={x.status}
                  className="rounded-full bg-navy-900/5 px-3 py-1 text-xs font-semibold text-navy-700"
                >
                  {statusLabel[x.status]} {x.count}
                </span>
              ))}
            </div>
          </section>
        )}

        {error && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {jobs.length === 0 && !error ? (
          <p className="enter ios-card p-6 text-center text-navy-500">
            ไม่มีรายการในกลุ่มนี้
          </p>
        ) : (
          <ul className="space-y-3">
            {jobs.map((j, i) => (
              <JobCard
                key={j.id}
                job={j}
                role={role}
                userId={user?.id}
                delay={100 + i * 60}
              />
            ))}
          </ul>
        )}
      </div>
    </PageShell>
  );
}