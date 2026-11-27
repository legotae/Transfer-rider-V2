import { notFound } from "next/navigation";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import { fetchExtraTypes } from "@/lib/extra";
import ExtraAdminForm from "../../ExtraAdminForm";
import { updateExtraAdmin } from "../../actions";

const toLocal = (iso: string | null) =>
  iso ? new Date(Date.parse(iso) + 7 * 3600 * 1000).toISOString().slice(0, 16) : "";

export default async function AdminEditExtraPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { supabase } = await requireAdminPage();

  const { data: task } = await supabase
    .from("porter_tasks")
    .select("id, task_no, porter_id, task_type, patient_ref, started_at, ended_at")
    .eq("id", id)
    .is("deleted_at", null)
    .maybeSingle();

  if (!task) notFound();

  const { data: porters } = await supabase
    .from("profiles")
    .select("id, full_name, is_active")
    .eq("role", "porter")
    .order("full_name");

  const options = (porters ?? []).map((p) => ({
    value: p.id as string,
    label: `${p.full_name?.trim() || "ไม่ระบุชื่อ"}${p.is_active ? "" : " (ปิดใช้งาน)"}`,
  }));

  // แก้ไขรายการเดิม เลือกได้ทุกประเภท (รวมที่ซ่อนอยู่ เพราะรายการเก่าอาจใช้ประเภทที่ซ่อนไปแล้ว)
  const types = await fetchExtraTypes(supabase, false);

  return (
    <PageShell
      eyebrow="แก้ไขงานเสริม"
      title={task.task_no}
      headerExtra={<BackLink href="/admin/extra" label="กลับรายการ" />}
    >
      <div className="pt-5">
        <ExtraAdminForm
          action={updateExtraAdmin}
          porters={options}
          types={types}
          backHref="/admin/extra"
          initial={{
            id: task.id,
            porter_id: task.porter_id,
            task_type: task.task_type,
            patient_ref: task.patient_ref,
            started_local: toLocal(task.started_at),
            ended_local: toLocal(task.ended_at),
          }}
        />
      </div>
    </PageShell>
  );
}