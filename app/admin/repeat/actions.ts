"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { error?: string; ok?: string };

const KEYS = ["emergency", "urgent", "normal", "general"] as const;

export async function saveRepeatSettings(
  _prev: Result | undefined,
  formData: FormData
): Promise<Result> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบใหม่" };

  const { data: me } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();
  if (!me || me.role !== "admin" || !me.is_active) {
    return { error: "ไม่มีสิทธิ์ดำเนินการนี้" };
  }

  const v = KEYS.map((k) => Number(formData.get(k)));
  if (v.some((n) => !Number.isInteger(n) || n < 1 || n > 120)) {
    return { error: "ใส่ตัวเลขจำนวนเต็ม 1-120 นาที ให้ครบทุกช่อง" };
  }

  const { error } = await supabase.rpc("admin_set_repeat_minutes", {
    p_emergency: v[0],
    p_urgent: v[1],
    p_normal: v[2],
    p_general: v[3],
  });

  if (error) {
    console.error("saveRepeatSettings error:", error);
    return {
      error:
        error.code === "P0001" || error.code === "42501"
          ? error.message
          : "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง",
    };
  }

  revalidatePath("/admin/repeat");
  return { ok: "บันทึกแล้ว มีผลกับออร์เดอร์ที่ส่งหลังจากนี้" };
}