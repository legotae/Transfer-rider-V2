import * as webpush from "web-push";
import { createAdminClient } from "@/lib/supabase/admin";
import { priorityLabel } from "@/lib/jobs";

export type PushPayload = {
  title: string;
  body: string;
  url?: string;
  tag?: string;
};

export type JobEvent = "new" | "accepted" | "completed" | "cancelled" | "returned";

let configured = false;

function configure(): boolean {
  if (configured) return true;

  const pub = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  const priv = process.env.VAPID_PRIVATE_KEY;
  const subject = process.env.VAPID_SUBJECT;
  if (!pub || !priv || !subject) return false;

  webpush.setVapidDetails(subject, pub, priv);
  configured = true;
  return true;
}

// ส่งไปยังทุกเครื่องที่ผู้ใช้เหล่านี้ลงทะเบียนไว้
export async function sendToUsers(
  userIds: string[],
  payload: PushPayload,
  ttlSeconds = 3600
) {
  const result = { configured: false, sent: 0, failed: 0 };
  if (!configure()) return result;
  result.configured = true;
  if (userIds.length === 0) return result;

  const admin = createAdminClient();
  const { data: subs, error } = await admin
    .from("push_subscriptions")
    .select("id, endpoint, p256dh, auth")
    .in("user_id", userIds);

  if (error) {
    console.error("load push subscriptions error:", error.code);
    return result;
  }

  const body = JSON.stringify({ url: "/", ...payload });
  const dead: number[] = [];

  await Promise.allSettled(
    (subs ?? []).map(async (s) => {
      try {
        await webpush.sendNotification(
          { endpoint: s.endpoint, keys: { p256dh: s.p256dh, auth: s.auth } },
          body,
          { TTL: ttlSeconds, urgency: "high" }
        );
        result.sent++;
      } catch (e) {
        result.failed++;
        const status = (e as { statusCode?: number }).statusCode;
        // 404/410 = เครื่องนั้นเลิกรับแล้ว ลบทิ้ง
        if (status === 404 || status === 410) dead.push(s.id);
        else console.error("push send error:", status ?? "unknown");
      }
    })
  );

  if (dead.length > 0) {
    await admin.from("push_subscriptions").delete().in("id", dead);
  }

  return result;
}

type JobForPush = {
  id: string;
  job_no: string;
  priority: string;
  created_by: string | null;
  assigned_to: string | null;
  from_loc: { name: string } | null;
  to_loc: { name: string } | null;
  creator: { full_name: string } | null;
  assignee: { full_name: string } | null;
};

// แจ้งเตือนตามเหตุการณ์ของใบงาน (เรียกหลังทำรายการสำเร็จ ไม่ทำให้หน้าจอช้าและไม่ทำให้รายการล้มเหลว)
export async function notifyJob(jobId: string, event: JobEvent, actorId?: string) {
  try {
    if (!configure()) return;

    const admin = createAdminClient();

    const { data } = await admin
      .from("transfer_jobs")
      .select(
        "id, job_no, priority, created_by, assigned_to, from_loc:locations!from_location_id(name), to_loc:locations!to_location_id(name), creator:profiles!created_by(full_name), assignee:profiles!assigned_to(full_name)"
      )
      .eq("id", jobId)
      .maybeSingle();

    const job = data as unknown as JobForPush | null;
    if (!job) return;

    const unit = job.creator?.full_name?.trim() || job.from_loc?.name || "ไม่ระบุหน่วย";
    const dest = job.to_loc?.name ?? "-";
    const prio = priorityLabel[job.priority] ?? job.priority;

    const withoutActor = (ids: string[]) => ids.filter((id) => id !== actorId);

    const porterIds = async () => {
      const { data: rows } = await admin
        .from("profiles")
        .select("id")
        .in("role", ["porter", "admin"])
        .eq("is_active", true);
      return (rows ?? []).map((r) => r.id as string);
    };

    const creatorIds = () => (job.created_by ? [job.created_by] : []);

    switch (event) {
      case "new":
        await sendToUsers(withoutActor(await porterIds()), {
          title: `มีออร์เดอร์ ${unit} เข้า`,
          body: `${prio} · ไป ${dest} · ${job.job_no}`,
          tag: `${job.job_no}-new`,
        });
        break;

      case "returned":
        await sendToUsers(withoutActor(await porterIds()), {
          title: `${job.job_no} กลับมารอรับงาน`,
          body: `${unit} → ${dest}`,
          tag: `${job.job_no}-returned`,
        });
        await sendToUsers(withoutActor(creatorIds()), {
          title: `${job.job_no} ถูกปล่อยคืน`,
          body: "พนักงานยกเลิกรับงาน กำลังรอพนักงานคนใหม่",
          tag: `${job.job_no}-returned-unit`,
        });
        break;

      case "cancelled": {
        const targets = job.assigned_to ? [job.assigned_to] : await porterIds();
        await sendToUsers(withoutActor(targets), {
          title: `${unit} ยกเลิกออร์เดอร์ ${job.job_no}`,
          body: `ปลายทาง ${dest}`,
          tag: `${job.job_no}-cancelled`,
        });
        break;
      }

      case "accepted":
        await sendToUsers(withoutActor(creatorIds()), {
          title: `${job.job_no} มีพนักงานรับงานแล้ว`,
          body: `${job.assignee?.full_name ?? "พนักงานเปล"} กำลังดำเนินการ`,
          tag: `${job.job_no}-accepted`,
        }, 1800);
        break;

      case "completed":
        await sendToUsers(withoutActor(creatorIds()), {
          title: `${job.job_no} ส่งผู้ป่วยเสร็จแล้ว`,
          body: `${unit} → ${dest}`,
          tag: `${job.job_no}-completed`,
        }, 1800);
        break;
    }
  } catch (e) {
    console.error("notifyJob error:", e);
  }
}