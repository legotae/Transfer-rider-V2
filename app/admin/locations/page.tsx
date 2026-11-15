import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import LocationManager from "./LocationManager";

export default async function AdminLocationsPage() {
  const { supabase } = await requireAdminPage();

  const { data, error } = await supabase
    .from("locations")
    .select("id, name, is_active")
    .order("name");

  if (error) console.error("load locations error:", error);

  return (
    <PageShell
      eyebrow="จัดการระบบ"
      title="จัดการจุดส่ง"
      headerExtra={<BackLink href="/admin" label="กลับเมนูจัดการระบบ" />}
    >
      <div className="px-4 pt-5">
        {error && (
          <p className="ios-card mb-3 px-4 py-3 text-sm text-rose-600">
            โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}
        <LocationManager locations={data ?? []} />
      </div>
    </PageShell>
  );
}