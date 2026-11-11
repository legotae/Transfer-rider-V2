"use server";

import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { sendToUsers } from "@/lib/push";

type Sub = { endpoint: string; keys: { p256dh: string; auth: string } };

const B64URL = /^[A-Za-z0-9_-]+={0,2}$/;
const MAX_DEVICES = 5;

async function activeUser() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;

  const { data: me } = await supabase
    .from("profiles")
    .select("is_active")
    .eq("id", user.id)
    .single();
  if (!me?.is_active) return null;

  return { supabase, userId: user.id };
}

// บันทึกเครื่องที่เปิดรับแจ้งเตือน (ถ้าเครื่องเดิมเคยลงทะเบียนไว้กับบัญชีอื่น จะย้ายมาเป็นของบัญชีนี้)
export async function savePushSubscription(
  sub: Sub,
  userAgent: string
): Promise<{ error?: string }> {
  const ctx = await activeUser();
  if (!ctx) return { error: "กรุณาเข้าสู่ระบบใหม่" };

  const endpoint = String(sub?.endpoint ?? "");
  const p256dh = String(sub?.keys?.p256dh ?? "");
  const auth = String(sub?.keys?.auth ?? "");

  if (
    !endpoint.startsWith("https://") ||
    endpoint.length > 600 ||
    !B64URL.test(p256dh) ||
    p256dh.length > 200 ||
    !B64URL.test(auth) ||
    auth.length > 100
  ) {
    return { error: "ข้อมูลการลงทะเบียนไม่ถูกต้อง" };
  }

  let admin;
  try {
    admin = createAdminClient();
  } catch {
    return { error: "ยังไม่ได้ตั้งค่า SUPABASE_SECRET_KEY ในไฟล์ .env.local" };
  }

  const { error } = await admin.from("push_subscriptions").upsert(
    {
      user_id: ctx.userId,
      endpoint,
      p256dh,
      auth,
      user_agent: String(userAgent ?? "").slice(0, 200),
      created_at: new Date().toISOString(),
    },
    { onConflict: "endpoint" }
  );

  if (error) {
    console.error("savePushSubscription error:", error.code);
    return { error: "บันทึกการลงทะเบียนไม่สำเร็จ กรุณาลองใหม่" };
  }

  // เก็บไว้ไม่เกิน 5 เครื่องล่าสุดต่อผู้ใช้
  const { data: rows } = await admin
    .from("push_subscriptions")
    .select("id")
    .eq("user_id", ctx.userId)
    .order("created_at", { ascending: false });

  const extra = (rows ?? []).slice(MAX_DEVICES).map((r) => r.id as number);
  if (extra.length > 0) {
    await admin.from("push_subscriptions").delete().in("id", extra);
  }

  return {};
}

// เครื่องนี้ยังลงทะเบียนไว้กับบัญชีที่ล็อกอินอยู่หรือไม่
export async function pushRegistered(endpoint: string): Promise<boolean> {
  const ctx = await activeUser();
  if (!ctx || !endpoint) return false;

  const { count } = await ctx.supabase
    .from("push_subscriptions")
    .select("id", { count: "exact", head: true })
    .eq("endpoint", endpoint);

  return (count ?? 0) > 0;
}

export async function removePushSubscription(
  endpoint: string
): Promise<{ error?: string }> {
  const ctx = await activeUser();
  if (!ctx) return {};

  const { error } = await ctx.supabase
    .from("push_subscriptions")
    .delete()
    .eq("endpoint", endpoint);

  if (error) {
    console.error("removePushSubscription error:", error.code);
    return { error: "ยกเลิกการลงทะเบียนไม่สำเร็จ" };
  }
  return {};
}

export async function sendTestPush(): Promise<{ sent: number; error?: string }> {
  const ctx = await activeUser();
  if (!ctx) return { sent: 0, error: "กรุณาเข้าสู่ระบบใหม่" };

  const res = await sendToUsers(
    [ctx.userId],
    {
      title: "ทดสอบแจ้งเตือน Transfer Rider",
      body: "ถ้าเห็นข้อความนี้ แปลว่าแจ้งเตือนทำงานปกติ",
      tag: "test",
    },
    300
  );

  if (!res.configured) {
    return { sent: 0, error: "ยังไม่ได้ตั้งค่ากุญแจแจ้งเตือนใน .env.local" };
  }
  return { sent: res.sent };
}