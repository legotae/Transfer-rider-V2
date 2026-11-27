import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import { fetchExtraTypes } from "@/lib/extra";
import ExtraTypeManager from "./ExtraTypeManager";

export default async function AdminExtraTypesPage() {
  const { supabase } = await requireAdminPage();
  const types = await fetchExtraTypes(supabase, false);

  return (
    <PageShell
      eyebrow="จัดการงานเสริม"
      title="ประเภทงานเสริม"
      headerExtra={<BackLink href="/admin/extra" label="กลับรายการงานเสริม" />}
    >
      <div className="px-4 pt-5">
        <ExtraTypeManager types={types} />
      </div>
    </PageShell>
  );
}