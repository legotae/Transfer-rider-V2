"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleanHn, isValidHn, HN_RULE_TEXT } from "@/lib/hn";
import { PRIORITY_VALUES, EQUIPMENT_VALUES } from "@/lib/job-options";

const NO_PERMISSION = "ไม่มีสิทธิ์ดำเนินการนี้";
const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const MAX_DELETE = 500;

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: me } = await supabase
    .from("profiles")
    .select("role, is_active")
    .eq("id", user.id)
    .single();

  if (!me || me.role !== "admin" || !me.is_active) return null;
  return { supabase, userId: user.id };
}

// ลบงานที่จบแล้วหลายรายการ (ซ่อน ไม่ลบจริง)
export async function deleteFinishedJobs(
  ids: string[]
): Promise<{ error?: string; deleted?: number }> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const clean = Array.isArray(ids)
    ? [...new Set(ids.filter((id) => typeof id === "string" && UUID_RE.test(id)))]
    : [];

  if (clean.length === 0) return { error: "ยังไม่ได้เลือกรายการ" };
  if (clean.length > MAX_DELETE) {
    return { error: `ลบได้ครั้งละไม่เกิน ${MAX_DELETE} รายการ` };
  }

  const { data, error } = await ctx.supabase.rpc("admin_delete_jobs", {
    p_ids: clean,
  });

  if (error) {
    console.error("deleteFinishedJobs error:", error);
    if (error.code === "P0001" || error.code === "42501") {
      return { error: error.message };
    }
    return { error: "ลบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }

  revalidatePath("/admin/jobs");
  revalidatePath("/", "layout");
  return { deleted: Number(data ?? 0) };
}

// แก้ไขงานที่จบแล้ว (ใช้กับ EditJobForm ตัวเดียวกับหน้าแก้ไขปกติ)
export async function updateFinishedJob(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const jobId = String(formData.get("job_id") ?? "");
  const hn = cleanHn(String(formData.get("patient_ref") ?? ""));
  const to = Number(formData.get("to_location_id"));
  const priority = String(formData.get("priority") ?? "");
  const equipment = String(formData.get("equipment") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  if (!UUID_RE.test(jobId)) return { error: "คำสั่งไม่ถูกต้อง" };
  if (!hn) return { error: "กรุณากรอก HN หรือสแกนบาร์โค้ด" };
  if (!isValidHn(hn)) return { error: HN_RULE_TEXT };
  if (!to) return { error: "กรุณาเลือกจุดส่ง" };
  if (!priority) return { error: "กรุณาเลือกความเร่งด่วน" };
  if (!PRIORITY_VALUES.includes(priority)) return { error: "ความเร่งด่วนไม่ถูกต้อง" };
  if (!equipment) return { error: "กรุณาเลือกอุปกรณ์" };
  if (!EQUIPMENT_VALUES.includes(equipment)) return { error: "อุปกรณ์ไม่ถูกต้อง" };

  const { error } = await ctx.supabase.rpc("admin_update_job", {
    p_job_id: jobId,
    p_patient_ref: hn,
    p_to_location_id: to,
    p_priority: priority,
    p_equipment: equipment,
    p_note: note || null,
  });

  if (error) {
    console.error("updateFinishedJob error:", error);
    if (error.code === "P0001" || error.code === "42501") {
      return { error: error.message };
    }
    return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }

  revalidatePath("/admin/jobs");
  revalidatePath("/", "layout");
  redirect("/admin/jobs");
}