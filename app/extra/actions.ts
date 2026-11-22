"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleanHn, isValidHn, HN_RULE_TEXT } from "@/lib/hn";

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function friendly(code: string | undefined, message: string, fallback: string) {
  return code === "P0001" || code === "42501" ? message : fallback;
}

// บันทึกงานเสริม (บันทึกทันที = ไปดูที่ประวัติ / จับเวลา = กลับหน้าแรกเห็นการ์ดกำลังทำ)
export async function createExtraTask(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { error: "กรุณาเข้าสู่ระบบใหม่" };

  const type = String(formData.get("task_type") ?? "");
  const { data: meta, error: typeError } = await supabase
    .from("extra_task_types")
    .select("category, hn_required")
    .eq("key", type)
    .eq("is_active", true)
    .maybeSingle();

  if (typeError) {
    console.error("createExtraTask type lookup error:", typeError);
    return { error: "ตรวจสอบประเภทรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }

  if (!meta) return { error: "กรุณาเลือกรายการ" };

  const hn = cleanHn(String(formData.get("patient_ref") ?? ""));
  if (meta.hn_required && !hn) return { error: "กรุณากรอก HN หรือสแกนบาร์โค้ด" };
  if (hn && !isValidHn(hn)) return { error: HN_RULE_TEXT };

  const { error } = await supabase.rpc("create_extra_task", {
    p_type: type,
    p_hn: hn || null,
  });

  if (error) {
    console.error("createExtraTask error:", error);
    return {
      error: friendly(error.code, error.message, "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"),
    };
  }

  revalidatePath("/", "layout");
  redirect(meta.category === "instant" ? "/history/extra?saved=1" : "/");
}

export async function finishExtraTask(id: string): Promise<{ error?: string }> {
  if (!UUID_RE.test(id)) return { error: "คำสั่งไม่ถูกต้อง" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("finish_extra_task", { p_id: id });

  if (error) {
    console.error("finishExtraTask error:", error);
    return {
      error: friendly(error.code, error.message, "จบงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"),
    };
  }

  revalidatePath("/", "layout");
  return {};
}

export async function discardExtraTask(id: string): Promise<{ error?: string }> {
  if (!UUID_RE.test(id)) return { error: "คำสั่งไม่ถูกต้อง" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("discard_extra_task", { p_id: id });

  if (error) {
    console.error("discardExtraTask error:", error);
    return {
      error: friendly(error.code, error.message, "ยกเลิกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง"),
    };
  }

  revalidatePath("/", "layout");
  return {};
}