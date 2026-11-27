"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";

const COOKIE_BASE = {
  path: "/",
  sameSite: "lax" as const,
  secure: process.env.NODE_ENV === "production",
};

export async function login(
  _prev: { error?: string } | undefined,
  formData: FormData
) {
  const email = String(formData.get("email") ?? "").trim();
  const password = String(formData.get("password") ?? "");
  const remember = formData.get("remember") === "on";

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

  // จดจำเครื่องนี้หรือไม่ (ไม่จดจำ = ปิดเบราว์เซอร์แล้วต้องล็อกอินใหม่)
  const jar = await cookies();
  jar.set("tr_remember", remember ? "1" : "0", {
    ...COOKIE_BASE,
    maxAge: 60 * 60 * 24 * 400,
  });
  if (remember) {
    jar.delete("tr_alive");
  } else {
    jar.set("tr_alive", "1", COOKIE_BASE); // คุกกี้ชั่วคราว หายเมื่อปิดเบราว์เซอร์
  }

  redirect("/");
}

export async function logout() {
  const supabase = await createClient();
  await supabase.auth.signOut();
  redirect("/login");
}