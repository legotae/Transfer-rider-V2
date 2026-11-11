"use client";

import Link from "next/link";
import { useCallback, useEffect, useState, useTransition } from "react";
import { Bell, BellOff, BellRing } from "lucide-react";
import { sendTestPush } from "@/app/push/actions";
import {
  disablePush,
  enablePush,
  getPushStatus,
  type PushStatus,
} from "@/lib/push-client";

const WHAT_YOU_GET: Record<string, string> = {
  porter:
    "ออร์เดอร์ใหม่ งานที่ถูกปล่อยคืน และงานที่คุณรับแล้วถูกยกเลิก",
  admin:
    "ออร์เดอร์ใหม่ งานที่ถูกปล่อยคืน และงานที่รับแล้วถูกยกเลิก",
  dispatcher:
    "เมื่อมีพนักงานรับงานของหน่วยคุณ ส่งผู้ป่วยเสร็จ หรืองานถูกปล่อยคืน",
};

type Msg = { type: "ok" | "error"; text: string } | null;

export default function PushSettings({ role }: { role: string }) {
  const [status, setStatus] = useState<PushStatus>("loading");
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();

  const refresh = useCallback(async () => {
    setStatus(await getPushStatus());
  }, []);

    useEffect(() => {
    let cancelled = false;
    getPushStatus().then((s) => {
      if (!cancelled) setStatus(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function turnOn() {
    setMsg(null);
    startTransition(async () => {
      const res = await enablePush();
      if (!res.ok) setMsg({ type: "error", text: res.error ?? "เปิดไม่สำเร็จ" });
      await refresh();
    });
  }

  function turnOff() {
    setMsg(null);
    startTransition(async () => {
      try {
        await disablePush(false);
      } catch (e) {
        console.error(e);
      }
      await refresh();
    });
  }

  function test() {
    setMsg(null);
    startTransition(async () => {
      const res = await sendTestPush();
      if (res.error) setMsg({ type: "error", text: res.error });
      else if (res.sent === 0)
        setMsg({
          type: "error",
          text: "ไม่มีเครื่องที่ลงทะเบียนไว้ ลองปิดแล้วเปิดแจ้งเตือนใหม่",
        });
      else
        setMsg({
          type: "ok",
          text: `ส่งแล้ว ${res.sent} เครื่อง ถ้าไม่เห็นแจ้งเตือน ให้เช็กว่าเครื่องไม่ได้เปิดโหมดห้ามรบกวน`,
        });
    });
  }

  const Icon = status === "on" ? BellRing : status === "off" ? Bell : BellOff;

  return (
    <div
      className="enter glass space-y-3 rounded-3xl p-4"
      style={{ animationDelay: "125ms" }}
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <Icon size={16} />
        แจ้งเตือนบนเครื่อง (แม้ล็อกหน้าจอ)
      </p>

      <p className="text-xs text-navy-500">
        คุณจะได้รับ: {WHAT_YOU_GET[role] ?? WHAT_YOU_GET.porter}{" "}
        ข้อความไม่แสดง HN หรือข้อมูลผู้ป่วย ตั้งค่านี้จำแยกตามแต่ละเครื่อง
      </p>

      {status === "loading" && (
        <p className="rounded-xl bg-white/70 px-3 py-2 text-xs text-navy-500">
          กำลังตรวจสอบเครื่องนี้...
        </p>
      )}

      {status === "unsupported" && (
        <p className="rounded-xl bg-amber-100/85 px-3 py-2 text-xs text-amber-800">
          เครื่องหรือเบราว์เซอร์นี้ไม่รองรับแจ้งเตือน (iPhone/iPad ต้องใช้ iOS/iPadOS
          16.4 ขึ้นไป) ยังใช้ระบบและฟังเสียงประกาศบนหน้าจอได้ตามปกติ
        </p>
      )}

      {status === "needs-install" && (
        <p className="rounded-xl bg-amber-100/85 px-3 py-2 text-xs text-amber-800">
          iPhone/iPad ต้องเพิ่มแอปลงหน้าจอโฮมก่อน แล้วเปิดแจ้งเตือนจากแอปที่ติดตั้ง{" "}
          <Link href="/install" className="font-semibold underline">
            ดูวิธีติดตั้ง
          </Link>
        </p>
      )}

      {status === "denied" && (
        <p className="rounded-xl bg-amber-100/85 px-3 py-2 text-xs text-amber-800">
          ถูกปิดกั้นการแจ้งเตือนของเว็บนี้ไว้ ต้องไปเปิดอนุญาตในตั้งค่าเบราว์เซอร์หรือเครื่อง
          แล้วโหลดหน้านี้ใหม่
        </p>
      )}

      {status === "off" && (
        <button
          type="button"
          onClick={turnOn}
          disabled={pending}
          className="glass-tiffany glass-press glass-sheen w-full rounded-2xl py-3 text-sm font-semibold disabled:opacity-60"
        >
          {pending ? "กำลังเปิด..." : "เปิดแจ้งเตือน"}
        </button>
      )}

      {status === "on" && (
        <>
          <p className="rounded-xl bg-tiffany-100/80 px-3 py-2 text-xs text-tiffany-600">
            เปิดแจ้งเตือนบนเครื่องนี้อยู่
          </p>
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={test}
              disabled={pending}
              className="glass-navy glass-press rounded-2xl py-3 text-sm font-semibold disabled:opacity-60"
            >
              ส่งแจ้งเตือนทดสอบ
            </button>
            <button
              type="button"
              onClick={turnOff}
              disabled={pending}
              className="glass glass-press rounded-2xl py-3 text-sm font-semibold text-rose-600 disabled:opacity-60"
            >
              ปิดแจ้งเตือน
            </button>
          </div>
        </>
      )}

      {msg && (
        <p
          className={`rounded-xl px-3 py-2 text-xs ${
            msg.type === "ok"
              ? "bg-tiffany-100/80 text-tiffany-600"
              : "bg-rose-100/80 text-rose-600"
          }`}
        >
          {msg.text}
        </p>
      )}
    </div>
  );
}