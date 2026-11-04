"use server";

import { createClient } from "@/lib/supabase/server";

export async function changePassword(
  _prev: { error?: string; ok?: string } | undefined,
  formData: FormData
): Promise<{ error?: string; ok?: string }> {
  const password = String(formData.get("password") ?? "");
  const confirm = String(formData.get("confirm") ?? "");

  if (password.length < 8) {
    return { error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
  }
  if (password !== confirm) {
    return { error: "รหัสผ่านทั้งสองช่องไม่ตรงกัน" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ password });

  if (error) {
    console.error("changePassword error:", error);
    if (error.message.toLowerCase().includes("different")) {
      return { error: "รหัสผ่านใหม่ต้องไม่ซ้ำกับรหัสผ่านเดิม" };
    }
    return {
      error: "เปลี่ยนรหัสผ่านไม่สำเร็จ ลองออกจากระบบแล้วเข้าใหม่ แล้วลองอีกครั้ง",
    };
  }

  return { ok: "เปลี่ยนรหัสผ่านเรียบร้อยแล้ว" };
}