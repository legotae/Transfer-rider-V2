import { Users, MapPin, Timer } from "lucide-react";
import PageShell from "@/components/PageShell";
import BackLink from "@/components/BackLink";
import { IosSection, IosIcon, IosLinkRow } from "@/components/ios";
import { requireAdminPage } from "@/lib/admin-guard";

export default async function AdminHome() {
  await requireAdminPage();

  return (
    <PageShell
      eyebrow="Transfer Rider"
      title="จัดการระบบ"
      headerExtra={<BackLink href="/profile" label="กลับตั้งค่า" />}
    >
      <div className="space-y-6 px-4 pt-5">
        <IosSection>
          <IosLinkRow
            href="/admin/users"
            icon={
              <IosIcon tone="bg-sky-500">
                <Users size={18} />
              </IosIcon>
            }
            title="จัดการผู้ใช้"
            subtitle="สร้างบัญชี ตั้งชื่อและบทบาท ปิดใช้งาน รีเซ็ตรหัสผ่าน"
          />
          <IosLinkRow
            href="/admin/locations"
            icon={
              <IosIcon tone="bg-indigo-500">
                <MapPin size={18} />
              </IosIcon>
            }
            title="จัดการจุดส่ง"
            subtitle="เพิ่ม แก้ชื่อ หรือซ่อนจุดส่งในรายการ"
          />
          <IosLinkRow
            href="/admin/settings"
            icon={
              <IosIcon tone="bg-fuchsia-500">
                <Timer size={18} />
              </IosIcon>
            }
            title="ตั้งค่าเวลา “รอเกินเวลา”"
            subtitle="กำหนดเวลาแยกตามระดับความเร่งด่วน"
          />
        </IosSection>
      </div>
    </PageShell>
  );
}