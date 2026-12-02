import Link from "next/link";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { requireAdminPage } from "@/lib/admin-guard";
import RepeatSettingsForm from "./RepeatSettingsForm";

const DEFAULTS: Record<string, number> = {
  emergency: 15,
  urgent: 15,
  normal: 15,
  general: 15,
};

export default async function AdminRepeatPage() {
  const { supabase } = await requireAdminPage();

  const { data, error } = await supabase
    .from("repeat_settings")
    .select("priority, minutes");

  if (error) console.error("load repeat settings error:", error);

  const initial: Record<string, number> = { ...DEFAULTS };
  for (const r of data ?? []) {
    const n = Number(r.minutes);
    if (r.priority in initial && Number.isFinite(n)) initial[r.priority] = n;
  }

  return (
    <PageShell
      eyebrow="จัดการระบบ"
      title="ตั้งค่าเวลาเรียกซ้ำ"
      headerExtra={<BackLink href="/admin" label="กลับเมนูจัดการระบบ" />}
    >
      <div className="space-y-4 px-4 pt-5">
        <p className="enter ios-card p-4 text-sm leading-relaxed text-navy-700">
          เมื่อออร์เดอร์ที่ยังไม่มีคนรับ <b>เกินเวลา</b> ระบบจะ <b>เรียกซ้ำครั้งที่ 1 ทันที</b>{" "}
          แล้วเรียกซ้ำอีกตามเวลาที่ตั้งด้านล่าง ไปเรื่อยๆ จนกว่าจะมีคนรับ (เวลาที่ถือว่า
          &quot;เกินเวลา&quot; ตั้งที่{" "}
          <Link href="/admin/settings" className="font-semibold text-tiffany-600">
            ตั้งค่าเวลา “รอเกินเวลา”
          </Link>
          ) การตั้งค่าใหม่มีผลกับออร์เดอร์ที่ส่งหลังจากบันทึก
        </p>

        {error && (
          <p className="ios-card px-4 py-3 text-sm text-rose-600">
            โหลดค่าตั้งไม่สำเร็จ กรุณารีเฟรชหน้านี้
          </p>
        )}

        <RepeatSettingsForm initial={initial} />
      </div>
    </PageShell>
  );
}