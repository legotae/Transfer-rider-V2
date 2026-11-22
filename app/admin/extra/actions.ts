"use server";

import type { SupabaseClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { cleanHn, isValidHn, HN_RULE_TEXT } from "@/lib/hn";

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
  return { supabase };
}

// วันเวลาจากช่องกรอก (เวลาไทย) -> ISO ของฐานข้อมูล
function parseLocal(v: string): string | null {
  const s = v.trim();
  if (!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?$/.test(s)) return null;
  const d = new Date(`${s.length === 16 ? `${s}:00` : s}+07:00`);
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

type Parsed =
  | { error: string }
  | {
      porter: string;
      type: string;
      hn: string;
      started: string;
      ended: string | null;
    };

async function parseForm(
  supabase: SupabaseClient,
  formData: FormData
): Promise<Parsed> {
  const porter = String(formData.get("porter_id") ?? "");
  const type = String(formData.get("task_type") ?? "");
  const hn = cleanHn(String(formData.get("patient_ref") ?? ""));
  const started = parseLocal(String(formData.get("started_at") ?? ""));
  const endedRaw = String(formData.get("ended_at") ?? "").trim();
  const ended = endedRaw ? parseLocal(endedRaw) : null;

  if (!UUID_RE.test(porter)) return { error: "กรุณาเลือกพนักงานเปล" };

  const { data: meta } = await supabase
    .from("extra_task_types")
    .select("category, hn_required")
    .eq("key", type)
    .maybeSingle();

  if (!meta) return { error: "กรุณาเลือกรายการ" };
  if (meta.hn_required && !hn) return { error: "กรุณากรอก HN" };
  if (hn && !isValidHn(hn)) return { error: HN_RULE_TEXT };
  if (!started) return { error: "กรุณาระบุวันเวลาเริ่ม" };
  if (endedRaw && !ended) return { error: "วันเวลาจบไม่ถูกต้อง" };
  if (ended && ended < started) return { error: "เวลาจบต้องไม่ก่อนเวลาเริ่ม" };

  return {
    porter,
    type,
    hn,
    started,
    ended: meta.category === "timed" ? ended : null,
  };
}

function friendly(code: string | undefined, message: string, fallback: string) {
  return code === "P0001" || code === "42501" ? message : fallback;
}

export async function createExtraAdmin(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const p = await parseForm(ctx.supabase, formData);
  if ("error" in p) return { error: p.error };

  const { error } = await ctx.supabase.rpc("admin_create_extra_task", {
    p_porter: p.porter,
    p_type: p.type,
    p_hn: p.hn || null,
    p_started: p.started,
    p_ended: p.ended,
  });

  if (error) {
    console.error("createExtraAdmin error:", error);
    return { error: friendly(error.code, error.message, "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง") };
  }

  revalidatePath("/", "layout");
  redirect("/admin/extra");
}

export async function updateExtraAdmin(
  _prev: { error?: string } | undefined,
  formData: FormData
): Promise<{ error?: string }> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const id = String(formData.get("task_id") ?? "");
  if (!UUID_RE.test(id)) return { error: "คำสั่งไม่ถูกต้อง" };

  const p = await parseForm(ctx.supabase, formData);
  if ("error" in p) return { error: p.error };

  const { error } = await ctx.supabase.rpc("admin_update_extra_task", {
    p_id: id,
    p_porter: p.porter,
    p_type: p.type,
    p_hn: p.hn || null,
    p_started: p.started,
    p_ended: p.ended,
  });

  if (error) {
    console.error("updateExtraAdmin error:", error);
    return { error: friendly(error.code, error.message, "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง") };
  }

  revalidatePath("/", "layout");
  redirect("/admin/extra");
}

export async function deleteExtraAdmin(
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

  let admin: ReturnType<typeof createAdminClient>;
  try {
    admin = createAdminClient();
  } catch (error) {
    console.error("deleteExtraAdmin admin client error:", error);
    return { error: "ลบไม่สำเร็จ กรุณาตรวจสอบการตั้งค่าระบบแล้วลองใหม่อีกครั้ง" };
  }

  const { data, error } = await admin
    .from("porter_tasks")
    .update({ deleted_at: new Date().toISOString() })
    .in("id", clean)
    .is("deleted_at", null)
    .select("id");

  if (error) {
    console.error("deleteExtraAdmin error:", error);
    return { error: friendly(error.code, error.message, "ลบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง") };
  }

  revalidatePath("/", "layout");
  return { deleted: data.length };
}