"use server";

import { after } from "next/server";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { cleanHn, isValidHn, HN_RULE_TEXT } from "@/lib/hn";
import { notifyJob } from "@/lib/push";
import type { CreateJobState } from "@/lib/jobs";

const PRIORITIES = ["emergency", "urgent", "normal", "general"];
const EQUIPMENTS = [
  "stretcher",
  "oxygen_stretcher",
  "wheelchair",
  "oxygen_wheelchair",
];

// เช็ก HN ซ้ำเฉพาะงานที่ยังไม่จบ ภายในกี่ชั่วโมงที่ผ่านมา
const DUPLICATE_WINDOW_HOURS = 24;

type RawDuplicate = {
  job_no: string;
  status: string;
  created_at: string;
  creator: { full_name: string } | null;
};

export async function createJob(
  _prev: CreateJobState | undefined,
  formData: FormData
): Promise<CreateJobState> {
  const hn = cleanHn(String(formData.get("patient_ref") ?? ""));
  const to = Number(formData.get("to_location_id"));
  const priority = String(formData.get("priority") ?? "");
  const equipment = String(formData.get("equipment") ?? "");
  const note = String(formData.get("note") ?? "").trim().slice(0, 500);
  const confirmDuplicate = formData.get("confirm_duplicate") === "1";

  if (!hn) return { error: "กรุณากรอก HN หรือสแกนบาร์โค้ด" };
  if (!isValidHn(hn)) return { error: HN_RULE_TEXT };
  if (!to) return { error: "กรุณาเลือกจุดส่ง" };
  if (!priority) return { error: "กรุณาเลือกความเร่งด่วน" };
  if (!PRIORITIES.includes(priority)) return { error: "ความเร่งด่วนไม่ถูกต้อง" };
  if (!equipment) return { error: "กรุณาเลือกอุปกรณ์" };
  if (!EQUIPMENTS.includes(equipment)) return { error: "อุปกรณ์ไม่ถูกต้อง" };

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("profiles")
    .select("full_name")
    .eq("id", user.id)
    .single();

  if (!profile?.full_name?.trim()) {
    return {
      error: "บัญชีนี้ยังไม่ได้ตั้งชื่อหน่วยงาน กรุณาแจ้งแอดมินให้ตั้งชื่อก่อน",
    };
  }

  // เตือนถ้า HN นี้มีงานที่ยังไม่จบอยู่แล้ว (ผู้ส่งกด "ยืนยันส่งซ้ำ" เพื่อข้ามได้)
  if (!confirmDuplicate) {
    const since = new Date(
      Date.now() - DUPLICATE_WINDOW_HOURS * 60 * 60 * 1000
    ).toISOString();

    const { data: dupes, error: dupError } = await supabase
      .from("transfer_jobs")
      .select("job_no, status, created_at, creator:profiles!created_by(full_name)")
      .eq("patient_ref", hn)
      .is("deleted_at", null)
      .in("status", ["pending", "accepted", "heading", "picked_up"])
      .gte("created_at", since)
      .order("created_at", { ascending: false })
      .limit(3);

    // ถ้าเช็กไม่สำเร็จ ให้ส่งงานต่อได้ (เป็นแค่คำเตือน ไม่ควรขวางงานจริง)
    if (dupError) console.error("duplicate check error:", dupError);

    if (dupes && dupes.length > 0) {
      return {
        hn,
        duplicates: (dupes as unknown as RawDuplicate[]).map((d) => ({
          job_no: d.job_no,
          status: d.status,
          created_at: d.created_at,
          sender: d.creator?.full_name ?? "-",
        })),
      };
    }
  }

  const { data: created, error } = await supabase
    .from("transfer_jobs")
    .insert({
      to_location_id: to,
      priority,
      equipment,
      patient_ref: hn,
      note: note || null,
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error || !created) {
    console.error("createJob error:", error);
    return { error: "สร้างใบงานไม่สำเร็จ กรุณาลองใหม่อีกครั้ง" };
  }

  // ส่งแจ้งเตือนหลังตอบผู้ใช้แล้ว ไม่ทำให้หน้าจอช้า
  after(() => notifyJob(created.id, "new", user.id));

  redirect("/");
}