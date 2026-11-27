"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

const NO_PERMISSION = "ไม่มีสิทธิ์ดำเนินการนี้";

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

type Result = { error?: string; ok?: string };

function friendly(code: string | undefined, message: string, fallback: string) {
  return code === "P0001" || code === "42501" ? message : fallback;
}

const isCategory = (v: string) => v === "instant" || v === "timed";

export async function createExtraType(
  label: string,
  category: string,
  hnRequired: boolean
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const name = String(label ?? "").trim();
  if (name.length < 1 || name.length > 40) return { error: "ชื่อรายการต้องมี 1-40 ตัวอักษร" };
  if (!isCategory(category)) return { error: "กรุณาเลือก จับเวลา หรือ บันทึกเลย" };

  const { error } = await ctx.supabase.rpc("admin_create_extra_type", {
    p_label: name,
    p_category: category,
    p_hn_required: !!hnRequired,
  });

  if (error) {
    console.error("createExtraType error:", error);
    return { error: friendly(error.code, error.message, "เพิ่มไม่สำเร็จ กรุณาลองใหม่อีกครั้ง") };
  }

  revalidatePath("/", "layout");
  return { ok: `เพิ่ม "${name}" แล้ว` };
}

export async function updateExtraType(
  key: string,
  v: {
    label: string;
    category: string;
    hnRequired: boolean;
    active: boolean;
    sort: number;
  }
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const name = String(v.label ?? "").trim();
  if (name.length < 1 || name.length > 40) return { error: "ชื่อรายการต้องมี 1-40 ตัวอักษร" };
  if (!isCategory(v.category)) return { error: "ประเภทไม่ถูกต้อง" };
  const sort = Number.isFinite(v.sort) ? Math.round(v.sort) : 100;

  const { error } = await ctx.supabase.rpc("admin_update_extra_type", {
    p_key: key,
    p_label: name,
    p_category: v.category,
    p_hn_required: !!v.hnRequired,
    p_active: !!v.active,
    p_sort: sort,
  });

  if (error) {
    console.error("updateExtraType error:", error);
    return { error: friendly(error.code, error.message, "บันทึกไม่สำเร็จ กรุณาลองใหม่อีกครั้ง") };
  }

  revalidatePath("/", "layout");
  return { ok: "บันทึกแล้ว" };
}

export async function deleteExtraType(key: string): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const { error } = await ctx.supabase.rpc("admin_delete_extra_type", { p_key: key });

  if (error) {
    console.error("deleteExtraType error:", error);
    return { error: friendly(error.code, error.message, "ลบไม่สำเร็จ กรุณาลองใหม่อีกครั้ง") };
  }

  revalidatePath("/", "layout");
  return { ok: "ลบแล้ว" };
}