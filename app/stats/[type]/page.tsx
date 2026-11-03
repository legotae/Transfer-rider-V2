import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import GlassHeader from "@/components/GlassHeader";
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
    <main>
      <LiveRefresh />
      <GlassHeader eyebrow="รายละเอียดวันนี้" title={meta.title}>
        <div className="mt-3 flex items-center justify-between">
          <Link
            href="/"
            className="glass glass-press flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-navy-700"
          >
            <ChevronLeft size={14} />
            กลับหน้าแรก
          </Link>
          <span className="text-sm text-navy-100">{jobs.length} รายการ</span>
        </div>
      </GlassHeader>

      {byStatus.length > 0 && (
        <section
          className="enter glass mx-4 mt-4 rounded-3xl p-4"
          style={{ animationDelay: "80ms" }}
        >
          <p className="mb-2 text-xs text-navy-500">สรุปตามสถานะ</p>
          <div className="flex flex-wrap gap-2">
            {byStatus.map((x) => (
              <span
                key={x.status}
                className="rounded-full bg-white/70 px-3 py-1 text-xs font-semibold text-navy-700"
              >
                {statusLabel[x.status]} {x.count}
              </span>
            ))}
          </div>
        </section>
      )}

      <section className="mt-4 px-4">
        {error && (
          <p className="glass mb-3 rounded-2xl px-4 py-3 text-sm text-rose-600">
            โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {jobs.length === 0 && !error ? (
          <p className="enter glass rounded-3xl p-6 text-center text-navy-500">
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
                delay={140 + i * 60}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}