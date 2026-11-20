import { notFound } from "next/navigation";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import EditJobForm from "@/app/job/[id]/edit/EditJobForm";
import { requireAdminPage } from "@/lib/admin-guard";
import { updateFinishedJob } from "@/app/admin/jobs/actions";

export default async function AdminEditFinishedJobPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();

  const { data: job } = await supabase
    .from("transfer_jobs")
    .select("id, job_no, status, patient_ref, to_location_id, priority, equipment, note")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!job) notFound();

  const finished = job.status === "completed" || job.status === "cancelled";

  if (!finished) {
    return (
      <PageShell
        eyebrow="แก้ไขงานที่จบแล้ว"
        title={job.job_no}
        headerExtra={<BackLink href="/admin/jobs" label="กลับรายการ" />}
      >
        <div className="px-4 pt-5">
          <p className="enter ios-card p-6 text-center text-sm text-navy-700">
            งานนี้ยังไม่จบ กรุณาแก้ไขจากหน้าแรก
          </p>
        </div>
      </PageShell>
    );
  }

  // จุดส่งทั้งหมด (รวมที่ซ่อนอยู่ เพราะใบงานเก่าอาจใช้จุดส่งที่ซ่อนไปแล้ว)
  const { data: locations } = await supabase
    .from("locations")
    .select("id, name, is_active")
    .order("name");

  const options = (locations ?? []).map((l) => ({
    id: l.id as number,
    name: l.is_active ? (l.name as string) : `${l.name} (ซ่อนอยู่)`,
  }));

  return (
    <PageShell
      eyebrow="แก้ไขงานที่จบแล้ว"
      title={job.job_no}
      headerExtra={<BackLink href="/admin/jobs" label="กลับรายการ" />}
    >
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
          locations={options}
          action={updateFinishedJob}
          backHref="/admin/jobs"
        />
      </div>
    </PageShell>
  );
}