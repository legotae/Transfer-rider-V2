import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import GlassHeader from "@/components/GlassHeader";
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
    <main>
      <GlassHeader eyebrow="จัดการระบบ" title="ตั้งค่าเวลา “รอเกินเวลา”">
        <Link
          href="/admin"
          className="glass glass-press mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-navy-700"
        >
          <ChevronLeft size={14} />
          กลับเมนูจัดการระบบ
        </Link>
      </GlassHeader>

      <div className="mt-4 px-4">
        {error && (
          <p className="glass mb-3 rounded-2xl px-4 py-3 text-sm text-rose-600">
            โหลดค่าตั้งไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}
        <SettingsForm initial={initial} />
      </div>
    </main>
  );
}