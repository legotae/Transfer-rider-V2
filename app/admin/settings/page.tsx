import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import SettingsForm from "./SettingsForm";

const DEFAULTS: Record<string, number> = {
  emergency: 5,
  urgent: 10,
  normal: 15,
  general: 30,
};

export default async function AdminSettingsPage() {
  const { supabase } = await requireAdminPage();

  const { data, error } = await supabase
    .from("app_settings")
    .select("key, value")
    .like("key", "overdue_minutes_%");

  if (error) console.error("load settings error:", error);

  const initial: Record<string, number> = { ...DEFAULTS };
  for (const r of data ?? []) {
    const k = r.key.replace("overdue_minutes_", "");
    const n = Number(r.value);
    if (k in initial && Number.isFinite(n)) initial[k] = n;
  }

  return (
    <PageShell
      eyebrow="จัดการระบบ"
      title="เวลา “รอเกินเวลา”"
      headerExtra={<BackLink href="/admin" label="กลับเมนูจัดการระบบ" />}
    >
      <div className="px-4 pt-5">
        {error && (
          <p className="ios-card mb-3 px-4 py-3 text-sm text-rose-600">
            โหลดค่าตั้งไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}
        <SettingsForm initial={initial} />
      </div>
    </PageShell>
  );
}