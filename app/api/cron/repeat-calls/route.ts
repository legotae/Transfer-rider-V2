import { timingSafeEqual } from "node:crypto";
import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function authorized(request: Request): boolean {
  const secret = process.env.CRON_SECRET;
  if (!secret || secret.length < 16) return false;

  const given = Buffer.from(request.headers.get("x-cron-secret") ?? "");
  const expected = Buffer.from(secret);
  return given.length === expected.length && timingSafeEqual(given, expected);
}

type Claimed = {
  job_id: string;
  job_no: string;
  call_no: number;
  building: string;
};

type Sub = {
  endpoint: string;
  p256dh: string;
  auth: string;
  user_id: string;
};

// ถูกเรียกทุก 1 นาทีโดยตัวตั้งเวลา: หาออร์เดอร์ที่ถึงรอบเรียกซ้ำใหม่ แล้วส่งแจ้งเตือนมือถือ
async function handle(request: Request) {
  if (!authorized(request)) return new Response("Unauthorized", { status: 401 });

  const subject = process.env.VAPID_SUBJECT;
  const publicKey = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const privateKey = process.env.VAPID_PRIVATE_KEY;
  if (!subject || !publicKey || !privateKey) {
    return Response.json({ error: "ยังไม่ได้ตั้งค่า VAPID" }, { status: 500 });
  }

  const admin = createAdminClient();

  const { data, error } = await admin.rpc("claim_repeat_calls");
  if (error) {
    console.error("claim_repeat_calls error:", error);
    return Response.json({ error: "claim_failed" }, { status: 500 });
  }

  const claimed = (data ?? []) as Claimed[];
  if (claimed.length === 0) return Response.json({ claimed: 0, sent: 0 });

  // เครื่องของพนักงานเปลและแอดมินที่เปิดใช้งานอยู่
  const subsRes = await admin
    .from("push_subscriptions")
    .select("endpoint, p256dh, auth, user_id");
  if (subsRes.error) {
    console.error("load push_subscriptions error:", subsRes.error);
    return Response.json(
      { error: "push_subscriptions_columns", claimed: claimed.length },
      { status: 500 }
    );
  }

  const subs = (subsRes.data ?? []) as Sub[];
  const userIds = [...new Set(subs.map((s) => s.user_id))];

  const { data: profs } = userIds.length
    ? await admin.from("profiles").select("id, role, is_active").in("id", userIds)
    : { data: [] as { id: string; role: string; is_active: boolean }[] };

  const okIds = new Set(
    (profs ?? [])
      .filter((p) => p.is_active && (p.role === "porter" || p.role === "admin"))
      .map((p) => p.id)
  );
  const targets = subs.filter((s) => okIds.has(s.user_id));

  webpush.setVapidDetails(subject, publicKey, privateKey);

  let sent = 0;
  const dead: string[] = [];

  for (const job of claimed) {
    const payload = JSON.stringify({
      title: `เรียกซ้ำออร์เดอร์ ${job.job_no}`,
      body: `${job.building} รอรับงานเกินเวลา (เรียกซ้ำครั้งที่ ${job.call_no})`,
      tag: `repeat-${job.job_id}-${job.call_no}`, // แต่ละครั้งไม่ทับกัน เพื่อให้ได้เสียง/สั่นทุกครั้ง
      url: "/",
    });

    await Promise.all(
      targets.map(async (t) => {
        try {
          await webpush.sendNotification(
            { endpoint: t.endpoint, keys: { p256dh: t.p256dh, auth: t.auth } },
            payload,
            { TTL: 600, urgency: "high" }
          );
          sent++;
        } catch (e) {
          const code = (e as { statusCode?: number }).statusCode;
          if (code === 404 || code === 410) dead.push(t.endpoint);
          else console.error("repeat push error:", code ?? e);
        }
      })
    );
  }

  // ลบเครื่องที่ยกเลิกการรับแจ้งเตือนไปแล้ว
  if (dead.length > 0) {
    await admin.from("push_subscriptions").delete().in("endpoint", [...new Set(dead)]);
  }

  return Response.json({ claimed: claimed.length, sent });
}

export const GET = handle;
export const POST = handle;