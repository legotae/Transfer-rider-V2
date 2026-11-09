import Link from "next/link";
import { Settings, ChevronRight, Smartphone } from "lucide-react";
import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";
import GlassHeader from "@/components/GlassHeader";
import ChangePasswordForm from "@/components/ChangePasswordForm";
import SoundSettings from "@/components/SoundSettings";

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

  return (
    <main>
      <GlassHeader eyebrow="โปรไฟล์" title={profile?.full_name || "ไม่ระบุชื่อ"}>
        <span className="glass-tiffany mt-3 inline-block rounded-full px-3 py-1 text-xs font-semibold">
          {roleLabel[profile?.role ?? ""] ?? "ไม่ทราบบทบาท"}
        </span>
      </GlassHeader>

      <section className="mt-4 space-y-3 px-4">
        <div
          className="enter glass glass-press rounded-3xl p-4"
          style={{ animationDelay: "60ms" }}
        >
          <p className="text-xs text-navy-500">อีเมล</p>
          <p className="mt-1 font-medium">{user?.email}</p>
        </div>

        {profile?.role === "admin" && (
          <Link
            href="/admin"
            className="enter glass glass-press glass-sheen flex items-center gap-3 rounded-3xl p-4"
            style={{ animationDelay: "100ms" }}
          >
            <span className="glass-navy flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
              <Settings size={20} />
            </span>
            <span className="flex-1">
              <span className="block font-semibold">จัดการระบบ</span>
              <span className="block text-xs text-navy-500">
                ผู้ใช้ จุดส่ง และเวลา “รอเกินเวลา”
              </span>
            </span>
            <ChevronRight size={18} className="text-navy-500" />
          </Link>
        )}

                {(profile?.role === "porter" || profile?.role === "admin") && (
          <SoundSettings />
        )}

        <Link
          href="/install"
          className="enter glass glass-press glass-sheen flex items-center gap-3 rounded-3xl p-4"
          style={{ animationDelay: "130ms" }}
        >
          <span className="glass-navy flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <Smartphone size={20} />
          </span>
          <span className="flex-1">
            <span className="block font-semibold">ติดตั้งแอปลงเครื่อง</span>
            <span className="block text-xs text-navy-500">
              เพิ่มไอคอนบนหน้าจอ เปิดเต็มจอ
            </span>
          </span>
          <ChevronRight size={18} className="text-navy-500" />
        </Link>

        <ChangePasswordForm />

        <form
          action={logout}
          className="enter"
          style={{ animationDelay: "200ms" }}
        >
          <button
            type="submit"
            className="glass glass-press glass-sheen w-full rounded-3xl py-3.5 font-semibold text-rose-500"
          >
            ออกจากระบบ
          </button>
        </form>
      </section>
    </main>
  );
}