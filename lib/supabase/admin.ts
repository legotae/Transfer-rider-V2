import { createClient } from "@supabase/supabase-js";

// ใช้เฉพาะฝั่งเซิร์ฟเวอร์ (server action / server component) เท่านั้น
// ห้าม import ไฟล์นี้จากไฟล์ที่ขึ้นต้นด้วย "use client"
export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SECRET_KEY;

  if (!url || !key) {
    throw new Error("ยังไม่ได้ตั้งค่า SUPABASE_SECRET_KEY ใน .env.local");
  }

  return createClient(url, key, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}