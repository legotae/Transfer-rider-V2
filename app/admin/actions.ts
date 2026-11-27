"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

type Result = { error?: string; ok?: string };

const ROLES = ["dispatcher", "porter", "admin"];
const PRIORITY_KEYS = ["emergency", "urgent", "normal", "general"];
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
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
  return { supabase, userId: user.id };
}

function tryAdminClient() {
  try {
    return createAdminClient();
  } catch (e) {
    console.error(e);
    return null;
  }
}

const KEY_MISSING = "ยังไม่ได้ตั้งค่า SUPABASE_SECRET_KEY ในไฟล์ .env.local";

const cleanName = (v: string) => v.trim().replace(/\s+/g, " ").slice(0, 60);

// มีแอดมินที่ใช้งานอยู่คนอื่น (นอกจาก excludeId) หรือไม่
async function hasOtherActiveAdmin(
  supabase: Awaited<ReturnType<typeof createClient>>,
  excludeId: string
) {
  const { count, error } = await supabase
    .from("profiles")
    .select("id", { count: "exact", head: true })
    .eq("role", "admin")
    .eq("is_active", true)
    .neq("id", excludeId);

  if (error) {
    console.error("count admins error:", error);
    return false;
  }
  return (count ?? 0) > 0;
}

// ===================== ผู้ใช้ =====================

export async function createUser(input: {
  name: string;
  email: string;
  role: string;
  password: string;
}): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const name = cleanName(input.name);
  const email = input.email.trim().toLowerCase();

  if (!name) return { error: "กรุณากรอกชื่อ (ชื่อหน่วยงานหรือชื่อพนักงาน)" };
  if (!EMAIL_RE.test(email)) return { error: "รูปแบบอีเมลไม่ถูกต้อง" };
  if (!ROLES.includes(input.role)) return { error: "บทบาทไม่ถูกต้อง" };
  if (input.password.length < 8) {
    return { error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
  }

  const admin = tryAdminClient();
  if (!admin) return { error: KEY_MISSING };

  const { data, error } = await admin.auth.admin.createUser({
    email,
    password: input.password,
    email_confirm: true,
    user_metadata: { full_name: name },
  });

  if (error || !data.user) {
    console.error("createUser error:", error);
    const duplicate =
      error?.code === "email_exists" ||
      error?.message?.toLowerCase().includes("already");
    return {
      error: duplicate ? "อีเมลนี้มีบัญชีอยู่แล้ว" : "สร้างบัญชีไม่สำเร็จ กรุณาลองใหม่",
    };
  }

  // ระบบสร้างแถวโปรไฟล์ให้อัตโนมัติ (บทบาทเริ่มต้นเป็นพนักงานเปล) ปรับให้ตรงที่เลือก
  const { error: upError } = await ctx.supabase
    .from("profiles")
    .update({ role: input.role, full_name: name })
    .eq("id", data.user.id);

  if (upError) {
    console.error("set profile error:", upError);
    await admin.auth.admin.deleteUser(data.user.id);
    return { error: "ตั้งค่าบทบาทไม่สำเร็จ ยกเลิกการสร้างบัญชีแล้ว กรุณาลองใหม่" };
  }

  revalidatePath("/admin/users");
  return { ok: `สร้างบัญชี ${email} เรียบร้อยแล้ว` };
}

export async function updateUser(
  id: string,
  name: string,
  role: string
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const cleaned = cleanName(name);
  if (!id) return { error: "คำสั่งไม่ถูกต้อง" };
  if (!cleaned) return { error: "กรุณากรอกชื่อ" };
  if (!ROLES.includes(role)) return { error: "บทบาทไม่ถูกต้อง" };

  const { data: target } = await ctx.supabase
    .from("profiles")
    .select("role")
    .eq("id", id)
    .single();
  if (!target) return { error: "ไม่พบผู้ใช้" };

  if (target.role === "admin" && role !== "admin") {
    if (id === ctx.userId) return { error: "ลดบทบาทของตัวเองไม่ได้" };
    if (!(await hasOtherActiveAdmin(ctx.supabase, id))) {
      return { error: "ต้องมีแอดมินที่ใช้งานได้อย่างน้อย 1 คน" };
    }
  }

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ full_name: cleaned, role })
    .eq("id", id);

  if (error) {
    console.error("updateUser error:", error);
    return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/admin/users");
  return { ok: "บันทึกแล้ว" };
}

export async function setUserActive(
  id: string,
  active: boolean
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };
  if (!id) return { error: "คำสั่งไม่ถูกต้อง" };

  const admin = tryAdminClient();
  if (!admin) return { error: KEY_MISSING };

  if (!active) {
    if (id === ctx.userId) return { error: "ปิดใช้งานบัญชีของตัวเองไม่ได้" };

    const { data: target } = await ctx.supabase
      .from("profiles")
      .select("role")
      .eq("id", id)
      .single();

    if (target?.role === "admin" && !(await hasOtherActiveAdmin(ctx.supabase, id))) {
      return { error: "ต้องมีแอดมินที่ใช้งานได้อย่างน้อย 1 คน" };
    }

    // ปิดสิทธิ์ใช้ข้อมูลก่อน แล้วค่อยห้ามเข้าสู่ระบบ
    const { error } = await ctx.supabase
      .from("profiles")
      .update({ is_active: false })
      .eq("id", id);
    if (error) {
      console.error("deactivate error:", error);
      return { error: "ปิดใช้งานไม่สำเร็จ กรุณาลองใหม่" };
    }

    const { error: banError } = await admin.auth.admin.updateUserById(id, {
      ban_duration: "876000h",
    });
    if (banError) {
      console.error("ban error:", banError);
      return {
        error:
          "ปิดสิทธิ์ใช้ข้อมูลแล้ว แต่สั่งห้ามเข้าสู่ระบบไม่สำเร็จ กรุณากดปิดใช้งานอีกครั้ง",
      };
    }

    revalidatePath("/admin/users");
    return { ok: "ปิดใช้งานบัญชีแล้ว" };
  }

  // เปิดใช้งาน: เลิกห้ามเข้าสู่ระบบก่อน แล้วค่อยคืนสิทธิ์
  const { error: unbanError } = await admin.auth.admin.updateUserById(id, {
    ban_duration: "none",
  });
  if (unbanError) {
    console.error("unban error:", unbanError);
    return { error: "เปิดใช้งานไม่สำเร็จ กรุณาลองใหม่" };
  }

  const { error } = await ctx.supabase
    .from("profiles")
    .update({ is_active: true })
    .eq("id", id);
  if (error) {
    console.error("activate error:", error);
    return { error: "เปิดใช้งานไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/admin/users");
  return { ok: "เปิดใช้งานบัญชีแล้ว" };
}

export async function resetPassword(
  id: string,
  password: string
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };
  if (!id) return { error: "คำสั่งไม่ถูกต้อง" };
  if (password.length < 8) {
    return { error: "รหัสผ่านต้องยาวอย่างน้อย 8 ตัวอักษร" };
  }

  const admin = tryAdminClient();
  if (!admin) return { error: KEY_MISSING };

  const { error } = await admin.auth.admin.updateUserById(id, { password });
  if (error) {
    console.error("resetPassword error:", error);
    return { error: "ตั้งรหัสผ่านใหม่ไม่สำเร็จ กรุณาลองใหม่" };
  }

  return { ok: "ตั้งรหัสผ่านใหม่แล้ว (แจ้งผู้ใช้ให้เปลี่ยนเองที่หน้าโปรไฟล์)" };
}

// ===================== จุดส่ง =====================

export async function addLocation(name: string): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const cleaned = cleanName(name);
  if (!cleaned) return { error: "กรุณากรอกชื่อจุดส่ง" };

  const { error } = await ctx.supabase.from("locations").insert({ name: cleaned });
  if (error) {
    console.error("addLocation error:", error);
    return {
      error:
        error.code === "23505"
          ? "มีชื่อจุดส่งนี้อยู่แล้ว"
          : "เพิ่มจุดส่งไม่สำเร็จ กรุณาลองใหม่",
    };
  }

  revalidatePath("/admin/locations");
  return { ok: `เพิ่ม "${cleaned}" แล้ว` };
}

export async function renameLocation(id: number, name: string): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const cleaned = cleanName(name);
  if (!Number.isInteger(id)) return { error: "คำสั่งไม่ถูกต้อง" };
  if (!cleaned) return { error: "กรุณากรอกชื่อจุดส่ง" };

  const { error } = await ctx.supabase
    .from("locations")
    .update({ name: cleaned })
    .eq("id", id);
  if (error) {
    console.error("renameLocation error:", error);
    return {
      error:
        error.code === "23505"
          ? "มีชื่อจุดส่งนี้อยู่แล้ว"
          : "แก้ชื่อไม่สำเร็จ กรุณาลองใหม่",
    };
  }

  revalidatePath("/admin/locations");
  return { ok: "บันทึกชื่อแล้ว" };
}

export async function setLocationActive(
  id: number,
  active: boolean
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };
  if (!Number.isInteger(id)) return { error: "คำสั่งไม่ถูกต้อง" };

  const { error } = await ctx.supabase
    .from("locations")
    .update({ is_active: active })
    .eq("id", id);
  if (error) {
    console.error("setLocationActive error:", error);
    return { error: "ทำรายการไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/admin/locations");
  return { ok: active ? "แสดงจุดส่งแล้ว" : "ซ่อนจุดส่งแล้ว" };
}

// ===================== เวลารอเกินเวลา =====================

export async function saveOverdueSettings(
  values: Record<string, number>
): Promise<Result> {
  const ctx = await requireAdmin();
  if (!ctx) return { error: NO_PERMISSION };

  const rows: { key: string; value: string }[] = [];
  for (const k of PRIORITY_KEYS) {
    const n = values[k];
    if (!Number.isInteger(n) || n < 1 || n > 720) {
      return { error: "เวลาต้องเป็นจำนวนเต็ม 1 ถึง 720 นาที" };
    }
    rows.push({ key: `overdue_minutes_${k}`, value: String(n) });
  }

  const { error } = await ctx.supabase
    .from("app_settings")
    .upsert(rows, { onConflict: "key" });
  if (error) {
    console.error("saveOverdueSettings error:", error);
    return { error: "บันทึกไม่สำเร็จ กรุณาลองใหม่" };
  }

  revalidatePath("/admin/settings");
  return { ok: "บันทึกแล้ว มีผลกับงานที่สร้างหลังจากนี้" };
}