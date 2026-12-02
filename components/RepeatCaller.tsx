"use client";

import { useEffect, useRef, useState } from "react";
import { createClient } from "@/lib/supabase/client";
import { announce, getSoundEnabled } from "@/lib/speech";
import { repeatCallText } from "@/lib/announce-repeat";
import { useNow } from "@/components/live-clock";
import { callNumber } from "@/components/RepeatBadge";

type Pending = {
  id: string;
  job_no: string;
  due_at: string;
  every: number;
  building: string;
};

type Row = {
  id: string;
  job_no: string;
  due_at: string | null;
  repeat_every_min: number | null;
  from_loc: { name: string } | null;
  creator: { full_name: string } | null;
};

// ดึงออร์เดอร์ที่รอรับและมีเวลากำหนด
async function fetchPending(): Promise<Pending[] | null> {
  const supabase = createClient();
  const { data, error } = await supabase
    .from("transfer_jobs")
    .select(
      "id, job_no, due_at, repeat_every_min, from_loc:locations!from_location_id(name), creator:profiles!created_by(full_name)"
    )
    .eq("status", "pending")
    .is("deleted_at", null)
    .not("due_at", "is", null);

  if (error || !data) return null;

  return (data as unknown as Row[])
    .filter((r) => r.due_at && r.repeat_every_min)
    .map((r) => ({
      id: r.id,
      job_no: r.job_no,
      due_at: r.due_at as string,
      every: r.repeat_every_min as number,
      building: r.from_loc?.name ?? r.creator?.full_name ?? "",
    }));
}

// ประกาศเสียง "เรียกซ้ำออร์เดอร์ ..." ตามรอบ (เฉพาะเครื่องที่เปิดเสียงอยู่)
// ไม่ประกาศย้อนหลังตอนเปิดหน้า/รีเฟรช เริ่มประกาศเฉพาะรอบใหม่ที่เกิดขึ้นหลังจากนั้น
export default function RepeatCaller() {
  const now = useNow();
  const [pending, setPending] = useState<Pending[]>([]);
  const spoken = useRef<Map<string, number>>(new Map());
  const queue = useRef<string[]>([]);
  const draining = useRef(false);

  // โหลดรายการ + อัปเดตเมื่อมีการเปลี่ยนแปลงของใบงาน + ทุก 60 วินาที
  useEffect(() => {
    let cancelled = false;
    let timer: number | undefined;

    const apply = (list: Pending[] | null) => {
      if (!cancelled && list) setPending(list);
    };

    fetchPending().then(apply);

    const interval = window.setInterval(() => {
      fetchPending().then(apply);
    }, 60_000);

    const supabase = createClient();
    const channel = supabase
      .channel("repeat-caller")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "transfer_jobs" },
        () => {
          window.clearTimeout(timer);
          timer = window.setTimeout(() => {
            fetchPending().then(apply);
          }, 600);
        }
      )
      .subscribe();

    return () => {
      cancelled = true;
      window.clearInterval(interval);
      window.clearTimeout(timer);
      supabase.removeChannel(channel);
    };
  }, []);

  // ตรวจทุกวินาที: มีรอบเรียกซ้ำใหม่ไหม
  useEffect(() => {
    if (now === 0) return;

    const alive = new Set(pending.map((p) => p.id));
    for (const id of [...spoken.current.keys()]) {
      if (!alive.has(id)) spoken.current.delete(id);
    }

    for (const p of pending) {
      const n = callNumber(now, p.due_at, p.every);
      const last = spoken.current.get(p.id);

      if (last === undefined) {
        // เพิ่งเห็นใบงานนี้: จำรอบปัจจุบันไว้ ไม่ประกาศย้อนหลัง
        spoken.current.set(p.id, n);
        continue;
      }
      if (n > last) {
        spoken.current.set(p.id, n);
        queue.current.push(repeatCallText(p.job_no, p.building));
      }
    }

    // ประกาศทีละรายการ เว้นช่วงให้เสียงพูดจบ
    const drain = () => {
      if (draining.current) return;
      const next = queue.current.shift();
      if (!next) return;
      draining.current = true;
      if (getSoundEnabled()) announce(next);
      window.setTimeout(() => {
        draining.current = false;
        drain();
      }, 7000);
    };
    drain();
  }, [now, pending]);

  return null;
}