"use server";

import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");

  if (!email || !password) {
    return { error: "กรุณากรอกอีเมลและรหัสผ่าน" };
  }

  const supabase = await createClient();
  const { error } = await supabase.auth.signInWithPassword({ email, password });

    if (error) {
        return { error: "อีเมลหรือรหัสผ่านไม่ถูกต้อง" };
  }

  // เช็กว่าบัญชียังเปิดใช้งานอยู่
  const {
    data: { user },
  } = await supabase.auth.getUser();
  const { data: profile } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", user!.id)
    .single();

  if (!profile?.is_active) {
    await supabase.auth.signOut();
    return { error: "บัญชีนี้ถูกปิดใช้งาน กรุณาติดต่อแอดมิน" };
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}