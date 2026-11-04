import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import GlassHeader from "@/components/GlassHeader";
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
    <main>
      <GlassHeader eyebrow="จัดการระบบ" title="จัดการจุดส่ง">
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
            โหลดรายการไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}
        <LocationManager locations={data ?? []} />
      </div>
    </main>
  );
}