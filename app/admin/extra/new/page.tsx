import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import { fetchExtraTypes } from "@/lib/extra";
import ExtraAdminForm from "../ExtraAdminForm";
import { createExtraAdmin } from "../actions";

export default async function AdminNewExtraPage() {
  const { supabase } = await requireAdminPage();

  const { data: porters } = await supabase
    .from("profiles")
    .select("id, full_name, is_active")
    .eq("role", "porter")
    .order("full_name");

  const options = (porters ?? []).map((p) => ({
    value: p.id as string,
    label: `${p.full_name?.trim() || "ไม่ระบุชื่อ"}${p.is_active ? "" : " (ปิดใช้งาน)"}`,
  }));

  // เพิ่มรายการใหม่ เลือกได้เฉพาะประเภทที่แสดงอยู่
  const types = await fetchExtraTypes(supabase, true);

  return (
    <PageShell
      eyebrow="จัดการงานเสริม"
      title="เพิ่มรายการ"
      headerExtra={<BackLink href="/admin/extra" label="กลับรายการ" />}
    >
      <div className="pt-5">
        <ExtraAdminForm
          action={createExtraAdmin}
          porters={options}
          types={types}
          backHref="/admin/extra"
        />
      </div>
    </PageShell>
  );
}