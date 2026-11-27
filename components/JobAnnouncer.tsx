"use client";

import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { Volume2 } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import {
  announce,
  getSoundEnabled,
  onSoundChange,
  unlockAudio,
} from "@/lib/speech";
import { newOrderText, cancelText, returnedText } from "@/lib/announce";

type JobRow = {
  id: string;
  job_no: string;
  status: string;
  created_by: string | null;
  from_location_id: number | null;
  deleted_at: string | null;
};

type Change = {
  eventType: string;
  new: JobRow;
  old: Partial<JobRow>;
};

export default function JobAnnouncer({
  role,
  userId,
}: {
  role: string | null;
  userId: string | null;
}) {
  const allowed = role === "porter" || role === "admin";
  const enabled = useSyncExternalStore(onSoundChange, getSoundEnabled, () => false);
  const [armed, setArmed] = useState(false);
  const recent = useRef(new Map<string, number>());

  // สถานะเปิด/ปิดเสียงของเครื่องนี้
  

  // รอให้ผู้ใช้แตะหน้าจอสักครั้ง เบราว์เซอร์จึงยอมให้มีเสียง
  useEffect(() => {
    const arm = () => {
      unlockAudio();
      setArmed(true);
    };
    window.addEventListener("pointerdown", arm, { once: true });
    window.addEventListener("keydown", arm, { once: true });
    return () => {
      window.removeEventListener("pointerdown", arm);
      window.removeEventListener("keydown", arm);
    };
  }, []);

  // ฟังเหตุการณ์งานเปลี่ยนแปลงแบบสด
  useEffect(() => {
    if (!allowed || !enabled) return;

    const supabase = createClient();
    const names = new Map<string, string>();

    async function buildingOf(job: JobRow): Promise<string> {
      if (job.created_by) {
        const cached = names.get(`u:${job.created_by}`);
        if (cached) return cached;
        const { data } = await supabase
          .from("profiles")
          .select("full_name")
          .eq("id", job.created_by)
          .maybeSingle();
        const name = data?.full_name?.trim();
        if (name) {
          names.set(`u:${job.created_by}`, name);
          return name;
        }
      }
      if (job.from_location_id) {
        const cached = names.get(`l:${job.from_location_id}`);
        if (cached) return cached;
        const { data } = await supabase
          .from("locations")
          .select("name")
          .eq("id", job.from_location_id)
          .maybeSingle();
        if (data?.name) {
          names.set(`l:${job.from_location_id}`, data.name);
          return data.name;
        }
      }
      return "ไม่ระบุหน่วย";
    }

    async function handle(change: Change) {
      const now = Date.now();
      for (const [k, t] of recent.current) {
        if (now - t > 10000) recent.current.delete(k);
      }

      let kind: "new" | "cancel" | "returned" | null = null;
      const job = change.new;

      if (change.eventType === "INSERT") {
        if (job.status !== "pending" || job.deleted_at) return;
        if (userId && job.created_by === userId) return; // เราสั่งเอง ไม่ประกาศซ้ำ
        kind = "new";
      } else if (change.eventType === "UPDATE") {
        const before = change.old.status;
        if (!before || before === job.status || job.deleted_at) return;
        if (job.status === "cancelled") kind = "cancel";
        else if (
          job.status === "pending" &&
          (before === "accepted" || before === "heading")
        ) {
          kind = "returned";
        }
      }
      if (!kind) return;

      const key = `${kind}:${job.id}`;
      if (recent.current.has(key)) return; // กันประกาศซ้ำจากเหตุการณ์ที่ส่งมาซ้ำ
      recent.current.set(key, now);

      const building = await buildingOf(job);
      if (kind === "new") announce(newOrderText(building));
      else if (kind === "cancel") announce(cancelText(building, job.job_no));
      else announce(returnedText(building, job.job_no));
    }

    const channel = supabase
      .channel("job-announcer")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transfer_jobs" },
        (payload) => {
          void handle(payload as unknown as Change);
        }
      )
      .subscribe();

    return () => {
      supabase.removeChannel(channel);
    };
  }, [allowed, enabled, userId]);

  // เปิดเสียงไว้แล้ว แต่ยังไม่มีการแตะหน้าจอหลังเปิดแอป
  if (!allowed || !enabled || armed) return null;

  return (
    <div className="pointer-events-none fixed inset-x-0 bottom-24 z-40 flex justify-center">
      <span className="glass pointer-events-auto flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold text-navy-700">
        <Volume2 size={16} />
        แตะหน้าจอเพื่อเปิดเสียงแจ้งเตือน
      </span>
    </div>
  );
}