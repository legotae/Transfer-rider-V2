import { createClient } from "@/lib/supabase/server";
import { logout } from "@/app/login/actions";
import GlassHeader from "@/components/GlassHeader";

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
          style={{ animationDelay: "100ms" }}
        >
          <p className="text-xs text-navy-500">อีเมล</p>
          <p className="mt-1 font-medium">{user?.email}</p>
        </div>

        <form
          action={logout}
          className="enter"
          style={{ animationDelay: "180ms" }}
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