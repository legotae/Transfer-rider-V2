import { notFound, redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import EditJobForm from "./EditJobForm";

export default async function EditJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role;
  if (role !== "dispatcher" && role !== "admin") redirect("/");

  const { data: job } = await supabase
    .from("transfer_jobs")
    .select(
      "id, job_no, status, patient_ref, to_location_id, priority, equipment, note, created_by"
    )
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!job) notFound();

  const open = job.status !== "completed" && job.status !== "cancelled";
  const allowed =
    role === "admin"
      ? open
      : job.created_by === user.id && job.status === "pending";

  const back = <BackLink href="/" label="กลับหน้าแรก" />;

  if (!allowed) {
    return (
      <PageShell
        eyebrow="แก้ไขใบงาน"
        title={job.job_no}
        headerExtra={back}
      >
        <div className="px-4 pt-5">
          <div className="enter ios-card p-6 text-center">
            <p className="font-medium">แก้ไขใบงานนี้ไม่ได้แล้ว</p>
            <p className="mt-1 text-sm text-navy-500">
              อาจมีพนักงานรับงานไปแล้ว งานจบหรือถูกยกเลิก หรือไม่ใช่งานของหน่วยคุณ
            </p>
            <Link
              href="/"
              className="tint-ink ios-press mt-4 inline-block rounded-2xl px-6 py-3 font-semibold"
            >
              กลับหน้าแรก
            </Link>
          </div>
        </div>
      </PageShell>
    );
  }

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  return (
    <PageShell eyebrow="แก้ไขใบงาน" title={job.job_no} headerExtra={back}>
      <div className="pt-5">
        <EditJobForm
          job={{
            id: job.id,
            patient_ref: job.patient_ref,
            to_location_id: job.to_location_id,
            priority: job.priority,
            equipment: job.equipment,
            note: job.note,
          }}
          locations={locations ?? []}
        />
      </div>
    </PageShell>
  );
}