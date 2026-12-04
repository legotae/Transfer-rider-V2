"use server";

import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleanHn, isValidHn, HN_RULE_TEXT } from "@/lib/hn";
import { PRIORITY_VALUES, EQUIPMENT_VALUES } from "@/lib/job-options";
import { notifyJob } from "@/lib/push";

const ALLOWED = ["accepted", "heading", "picked_up", "completed"];

// ข้อความที่เราเขียนเองในฐานข้อมูล (ภาษาไทย) แสดงให้ผู้ใช้เห็นได้
// ข้อผิดพลาดอื่นแสดงแบบทั่วไป ไม่เผยรายละเอียดระบบ
function toResult(
  error: { code?: string; message: string },
  tag: string
): { error: string } {
  console.error(`${tag} error:`, error);
  if (error.code === "P0001" || error.code === "42501") {
    return { error: error.message };
  }
  return { error: "ทำรายการไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
}

// ===== พนักงานเปล: เดินหน้าสถานะ =====
export async function advanceJob(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const jobId = String(formData.get("job_id") ?? "");
  const to = String(formData.get("to") ?? "");

  if (!jobId || !ALLOWED.includes(to)) {
    return { error: "คำสั่งไม่ถูกต้อง" };
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.rpc("advance_job", {
    p_job_id: jobId,
    p_to: to,
  });

  if (error) return toResult(error, "advanceJob");

  if (to === "accepted" || to === "completed") {
    after(() => notifyJob(jobId, to, user?.id));
  }

  revalidatePath("/", "layout");
  return {};
}

// ===== ผู้สั่งงาน/แอดมิน: ยกเลิกงาน =====
export async function cancelJob(jobId: string): Promise<{ error?: string }> {
  if (!jobId) return { error: "คำสั่งไม่ถูกต้อง" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.rpc("cancel_job", { p_job_id: jobId });
  if (error) return toResult(error, "cancelJob");

  after(() => notifyJob(jobId, "cancelled", user?.id));

  revalidatePath("/", "layout");
  return {};
}

// ===== ผู้สั่งงาน/แอดมิน: ลบงาน (ซ่อน ไม่ลบจริง) =====
export async function deleteJob(jobId: string): Promise<{ error?: string }> {
  if (!jobId) return { error: "คำสั่งไม่ถูกต้อง" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("delete_job", { p_job_id: jobId });
  if (error) return toResult(error, "deleteJob");

  revalidatePath("/", "layout");
  return {};
}

// ===== ผู้สั่งงาน/แอดมิน: บันทึกการแก้ไขใบงาน =====
export async function updateJob(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const jobId = String(formData.get("job_id") ?? "");
  const hn = cleanHn(String(formData.get("patient_ref") ?? ""));
  const to = Number(formData.get("to_location_id"));
  const priority = String(formData.get("priority") ?? "");
  const equipment = String(formData.get("equipment") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);

  if (!jobId) return { error: "คำสั่งไม่ถูกต้อง" };
  if (!hn) return { error: "กรุณากรอก HN หรือสแกนบาร์โค้ด" };
  if (!isValidHn(hn)) return { error: HN_RULE_TEXT };
  if (!to) return { error: "กรุณาเลือกจุดส่ง" };
  if (!priority) return { error: "กรุณาเลือกความเร่งด่วน" };
  if (!PRIORITY_VALUES.includes(priority)) return { error: "ความเร่งด่วนไม่ถูกต้อง" };
  if (!equipment) return { error: "กรุณาเลือกอุปกรณ์" };
  if (!EQUIPMENT_VALUES.includes(equipment)) return { error: "อุปกรณ์ไม่ถูกต้อง" };

  const supabase = await createClient();
  const { error } = await supabase.rpc("update_job", {
    p_job_id: jobId,
    p_patient_ref: hn,
    p_to_location_id: to,
    p_priority: priority,
    p_equipment: equipment,
    p_note: note || null,
  });

  if (error) return toResult(error, "updateJob");

  revalidatePath("/", "layout");
  redirect("/");
}

// ===== พนักงานเปล/แอดมิน: ยกเลิกรับงาน (ปล่อยงานคืนให้คนอื่นรับแทน) =====
const RELEASE_REASON_TEXT: Record<string, string> = {
  busy: "ติดงานอื่น",
  unavailable: "ไม่พร้อมปฏิบัติงาน",
  other: "อื่นๆ",
};

export async function releaseJob(
  jobId: string,
  reason: string
): Promise<{ error?: string }> {
  if (!jobId) return { error: "คำสั่งไม่ถูกต้อง" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const { error } = await supabase.rpc("release_job", {
    p_job_id: jobId,
    p_reason: RELEASE_REASON_TEXT[reason] ?? null,
  });

  if (error) return toResult(error, "releaseJob");

  after(() => notifyJob(jobId, "returned", user?.id));

  revalidatePath("/", "layout");
  return {};
}