import {
  Users,
  MapPin,
  Timer,
  ClipboardCheck,
  ListPlus,
  Megaphone,
} from "lucide-react";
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
        <IosSection title="การจัดการ">
          <IosLinkRow
            href="/admin/users"
            icon={
              <IosIcon tone="bg-sky-500">
                <Users size={18} />
              </IosIcon>
            }
            title="จัดการผู้ใช้"
            subtitle="สร้างบัญชี ตั้งบทบาท ปิดใช้งาน รีเซ็ตรหัสผ่าน"
          />
          <IosLinkRow
            href="/admin/locations"
            icon={
              <IosIcon tone="bg-tiffany-500">
                <MapPin size={18} />
              </IosIcon>
            }
            title="จัดการจุดส่ง"
            subtitle="เพิ่ม แก้ชื่อ หรือซ่อนจุดส่ง"
          />
          <IosLinkRow
            href="/admin/settings"
            icon={
              <IosIcon tone="bg-indigo-500">
                <Timer size={18} />
              </IosIcon>
            }
            title="ตั้งค่าเวลา “รอเกินเวลา”"
            subtitle="แยกตามระดับความเร่งด่วน"
          />
          <IosLinkRow
            href="/admin/repeat"
            icon={
              <IosIcon tone="bg-orange-500">
                <Megaphone size={18} />
              </IosIcon>
            }
            title="ตั้งค่าเวลาเรียกซ้ำ"
            subtitle="เรียกซ้ำออร์เดอร์ที่เกินเวลาทุกกี่นาที แยกตามความเร่งด่วน"
          />
          <IosLinkRow
            href="/admin/jobs"
            icon={
              <IosIcon tone="bg-rose-500">
                <ClipboardCheck size={18} />
              </IosIcon>
            }
            title="จัดการงานที่จบแล้ว"
            subtitle="แก้ไขหรือลบงานที่สำเร็จ/ยกเลิก เลือกลบหลายรายการได้"
          />
          <IosLinkRow
            href="/admin/extra"
            icon={
              <IosIcon tone="bg-blue-500">
                <ListPlus size={18} />
              </IosIcon>
            }
            title="จัดการงานเสริมพนักงานเปล"
            subtitle="เพิ่ม แก้ไข หรือลบรายการงานเสริม"
          />
        </IosSection>
      </div>
    </PageShell>
  );
}