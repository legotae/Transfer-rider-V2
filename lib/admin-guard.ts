import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

// ใช้ที่ต้นหน้าของทุกหน้าแอดมิน ถ้าไม่ใช่แอดมินจะถูกส่งกลับหน้าแรก
export async function requireAdminPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: me } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .single();

  if (me?.role !== "admin") redirect("/");

  return { supabase, userId: user.id };
}