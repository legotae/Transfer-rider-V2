import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import GlassHeader from "@/components/GlassHeader";
import JobCard from "@/components/JobCard";
import LiveRefresh from "@/components/LiveRefresh";
import {
  type Job,
  JOB_SELECT,
  startOfTodayBangkok,
  computeStats,
} from "@/lib/jobs";

export default async function Home() {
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

  if (error) console.error("load jobs error:", error);

  const jobs = (data ?? []) as unknown as Job[];
  const stats = computeStats(jobs);

  const cards = [
    { type: "total", label: "สั่งทั้งหมด", value: stats.total, tone: "glass-navy" },
    { type: "completed", label: "สำเร็จแล้ว", value: stats.completed, tone: "glass-tiffany" },
    { type: "unfinished", label: "ยังไม่สำเร็จ", value: stats.unfinished, tone: "glass text-navy-900" },
    { type: "overdue", label: "รอเกินเวลา", value: stats.overdue, tone: "glass-rose" },
  ];

  return (
    <main>
      <LiveRefresh />
      <GlassHeader eyebrow="Transfer Rider" title="ภาพรวมวันนี้" />

      <section className="mt-4 grid grid-cols-2 gap-3 px-4">
        {cards.map((c, i) => (
          <Link
            key={c.type}
            href={`/stats/${c.type}`}
            className={`enter glass-press glass-sheen block rounded-3xl p-4 ${c.tone}`}
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <p className="text-sm opacity-80">{c.label}</p>
            <p className="mt-1 text-3xl font-bold">{c.value}</p>
            <p className="mt-1 text-[11px] opacity-60">ดูรายละเอียด ›</p>
          </Link>
        ))}
      </section>

      <section className="mt-6 px-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="text-lg font-semibold">รายการงานวันนี้</h2>
          <Link href="/history" className="text-sm font-semibold text-tiffany-600">
            ประวัติทั้งหมด ›
          </Link>
        </div>

        {error && (
          <p className="glass mb-3 rounded-2xl px-4 py-3 text-sm text-rose-600">
            โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        {jobs.length === 0 && !error ? (
          <p className="enter glass rounded-3xl p-6 text-center text-navy-500">
            ยังไม่มีงานวันนี้
          </p>
        ) : (
          <ul className="space-y-3">
            {jobs.map((j, i) => (
              <JobCard
                key={j.id}
                job={j}
                role={role}
                userId={user?.id}
                delay={280 + i * 60}
              />
            ))}
          </ul>
        )}
      </section>
    </main>
  );
}