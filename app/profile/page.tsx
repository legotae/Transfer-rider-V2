import { Smartphone, Settings, Monitor } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import PageShell from "@/components/PageShell";
import ProfileSettings from "@/components/ProfileSettings";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import LogoutButton from "@/components/LogoutButton";
import { IosSection, IosIcon, IosLinkRow } from "@/components/ios";

const roleLabel: Record<string, string> = {
  admin: "แอดมิน",
  dispatcher: "ผู้สั่งงาน",
  porter: "ผู้ใช้งาน (พนักงานเปล)",
};

export default async function ProfilePage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name, role")
    .eq("id", user!.id)
    .single();

  const role = profile?.role ?? "";
  const name: string = profile?.full_name?.trim() || "ไม่ระบุชื่อ";
  const initial: string =
    Array.from(name.replace(/^[เแโไใ]+/, ""))[0]?.toUpperCase() ?? "?";

  return (
    <PageShell eyebrow="Transfer Rider" title="ตั้งค่า">
      <div className="space-y-6 px-4 pt-5">
        {/* การ์ดบัญชี แบบ Apple ID */}
        <section className="enter ios-group">
          <div className="flex items-center gap-4 p-4">
            <span className="flex h-16 w-16 shrink-0 items-center justify-center rounded-full bg-linear-to-br from-tiffany-400 to-navy-700 text-2xl font-bold text-white shadow-md shadow-navy-900/20">
              {initial}
            </span>
            <div className="min-w-0">
              <p className="truncate text-lg font-bold text-navy-900">{name}</p>
              <p className="text-sm text-navy-700">
                {roleLabel[role] ?? "ไม่ทราบบทบาท"}
              </p>
              <p className="truncate text-xs text-navy-500">{user?.email}</p>
            </div>
          </div>
        </section>

        {role && <ProfileSettings role={role} />}

        <IosSection title="แอป" delay={140}>
          <IosLinkRow
            href="/install"
            icon={
              <IosIcon tone="bg-tiffany-500">
                <Smartphone size={18} />
              </IosIcon>
            }
            title="ติดตั้งแอปลงเครื่อง"
            subtitle="เพิ่มไอคอนบนหน้าจอ เปิดเต็มจอ"
          />
          {(role === "porter" || role === "admin") && (
            <IosLinkRow
              href="/board"
              icon={
                <IosIcon tone="bg-indigo-500">
                  <Monitor size={18} />
                </IosIcon>
              }
              title="จอประกาศ"
              subtitle="โหมดจอรวมสำหรับห้องพนักงานเปล ตัวใหญ่ กันจอดับ พูดประกาศ"
            />
          )}
          {role === "admin" && (
            <IosLinkRow
              href="/admin"
              icon={
                <IosIcon tone="bg-navy-700">
                  <Settings size={18} />
                </IosIcon>
              }
              title="จัดการระบบ"
              subtitle="ผู้ใช้ จุดส่ง และเวลา “รอเกินเวลา”"
            />
          )}
        </IosSection>

        <ChangePasswordForm />

        <LogoutButton />
      </div>
    </PageShell>
  );
}