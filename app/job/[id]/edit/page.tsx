import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import GlassHeader from "@/components/GlassHeader";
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

  if (!allowed) {
    return (
      <main>
        <GlassHeader eyebrow="แก้ไขใบงาน" title={job.job_no} />
        <div className="enter glass mx-4 mt-4 rounded-3xl p-6 text-center">
          <p className="font-medium">แก้ไขใบงานนี้ไม่ได้แล้ว</p>
          <p className="mt-1 text-sm text-navy-500">
            อาจมีพนักงานรับงานไปแล้ว งานจบหรือถูกยกเลิก หรือไม่ใช่งานของหน่วยคุณ
          </p>
          <Link
            href="/"
            className="glass-navy glass-press mt-4 inline-block rounded-2xl px-6 py-3 font-semibold"
          >
            กลับหน้าแรก
          </Link>
        </div>
      </main>
    );
  }

  const { data: locations } = await supabase
    .from("locations")
    .select("id, name")
    .eq("is_active", true)
    .order("name");

  return (
    <main>
      <GlassHeader eyebrow="แก้ไขใบงาน" title={job.job_no} />
      <div className="mt-4">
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
    </main>
  );
}