"use client";

import { useEffect, useState, useSyncExternalStore, useTransition } from "react";
import { Volume2, Play, Bell, Send } from "lucide-react";
import IosSwitch from "@/components/IosSwitch";
import { IosIcon } from "@/components/ios";
import { sendTestPush } from "@/app/push/actions";
import {
  disablePush,
  enablePush,
  getPushStatus,
  type PushStatus,
} from "@/lib/push-client";
import {
  announce,
  getSoundEnabled,
  getVoiceStatus,
  onSoundChange,
  onVoicesChange,
  setSoundEnabled,
  unlockAudio,
  type VoiceStatus,
} from "@/lib/speech";
import { newOrderText } from "@/lib/announce";

type Msg = { type: "ok" | "error"; text: string } | null;

const WHAT_YOU_GET: Record<string, string> = {
  porter: "ออร์เดอร์ใหม่ งานที่ถูกปล่อยคืน และงานที่คุณรับแล้วถูกยกเลิก",
  admin: "ออร์เดอร์ใหม่ งานที่ถูกปล่อยคืน และงานที่รับแล้วถูกยกเลิก",
  dispatcher: "เมื่อมีพนักงานรับงานของหน่วยคุณ ส่งผู้ป่วยเสร็จ หรืองานถูกปล่อยคืน",
};

const PUSH_SUB: Record<PushStatus, string> = {
  loading: "กำลังตรวจสอบเครื่องนี้...",
  unsupported: "เครื่องหรือเบราว์เซอร์นี้ไม่รองรับ (iPhone/iPad ต้อง iOS 16.4 ขึ้นไป)",
  "needs-install": "iPhone/iPad ต้องติดตั้งแอปลงหน้าจอโฮมก่อน",
  denied: "ถูกปิดกั้นการแจ้งเตือน ต้องเปิดอนุญาตในตั้งค่าเครื่อง",
  off: "รับแจ้งออร์เดอร์แม้ล็อกหน้าจอ",
  on: "เปิดอยู่บนเครื่องนี้",
};

export default function ProfileSettings({ role }: { role: string }) {
  const canSound = role === "porter" || role === "admin";

  const soundOn = useSyncExternalStore(onSoundChange, getSoundEnabled, () => false);
  const voice = useSyncExternalStore<VoiceStatus>(
    onVoicesChange,
    getVoiceStatus,
    () => "unknown"
  );

  const [push, setPush] = useState<PushStatus>("loading");
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    let cancelled = false;
    getPushStatus().then((s) => {
      if (!cancelled) setPush(s);
    });
    return () => {
      cancelled = true;
    };
  }, []);

  function toggleSound(next: boolean) {
    unlockAudio();
    setSoundEnabled(next);
    if (next) announce("เปิดเสียงแจ้งเตือนแล้วค่ะ");
  }

  function testSound() {
    unlockAudio();
    announce(newOrderText("ตึกหญิง"));
  }

  function togglePush(next: boolean) {
    setMsg(null);
    startTransition(async () => {
      if (next) {
        const res = await enablePush();
        if (!res.ok) setMsg({ type: "error", text: res.error ?? "เปิดไม่สำเร็จ" });
      } else {
        try {
          await disablePush(false);
        } catch (e) {
          console.error(e);
        }
      }
      setPush(await getPushStatus());
    });
  }

  function testPush() {
    setMsg(null);
    startTransition(async () => {
      const res = await sendTestPush();
      if (res.error) {
        setMsg({ type: "error", text: res.error });
      } else if (res.sent === 0) {
        setMsg({
          type: "error",
          text: "ไม่มีเครื่องที่ลงทะเบียนไว้ ลองปิดแล้วเปิดแจ้งเตือนใหม่",
        });
      } else {
        setMsg({
          type: "ok",
          text: `ส่งแล้ว ${res.sent} เครื่อง ถ้าไม่เห็นแจ้งเตือน ให้เช็กว่าเครื่องไม่ได้เปิดโหมดห้ามรบกวน`,
        });
      }
    });
  }

  const pushToggleable = push === "off" || push === "on";

  return (
    <section className="enter" style={{ animationDelay: "100ms" }}>
      <h2 className="mb-1.5 px-4 text-xs font-semibold text-navy-500">
        เสียงและการแจ้งเตือน
      </h2>

      <div className="ios-group">
        {canSound && (
          <>
            <div className="ios-row">
              <IosIcon tone="bg-sky-500">
                <Volume2 size={18} />
              </IosIcon>
              <span className="min-w-0 flex-1">
                <span className="block font-medium text-navy-900">
                  เสียงประกาศออร์เดอร์
                </span>
                <span className="block text-xs text-navy-500">
                  พูดชื่อตึกเมื่อมีออร์เดอร์ (ตอนเปิดแอปค้างไว้)
                </span>
              </span>
              <IosSwitch
                checked={soundOn}
                onChange={toggleSound}
                label="เสียงประกาศออร์เดอร์"
              />
            </div>

            <button type="button" onClick={testSound} className="ios-row">
              <IosIcon tone="bg-indigo-500">
                <Play size={18} />
              </IosIcon>
              <span className="flex-1 font-medium text-navy-900">ทดสอบเสียง</span>
            </button>
          </>
        )}

        <div className="ios-row">
          <IosIcon tone="bg-rose-500">
            <Bell size={18} />
          </IosIcon>
          <span className="min-w-0 flex-1">
            <span className="block font-medium text-navy-900">
              แจ้งเตือนบนเครื่อง
            </span>
            <span className="block text-xs text-navy-500">{PUSH_SUB[push]}</span>
          </span>
          <IosSwitch
            checked={push === "on"}
            onChange={togglePush}
            disabled={!pushToggleable || pending}
            label="แจ้งเตือนบนเครื่อง"
          />
        </div>

        {push === "on" && (
          <button
            type="button"
            onClick={testPush}
            disabled={pending}
            className="ios-row disabled:opacity-60"
          >
            <IosIcon tone="bg-navy-700">
              <Send size={18} />
            </IosIcon>
            <span className="flex-1 font-medium text-navy-900">
              ส่งแจ้งเตือนทดสอบ
            </span>
          </button>
        )}
      </div>

      <p className="mt-1.5 px-4 text-xs text-navy-500">
        คุณจะได้รับแจ้งเตือน: {WHAT_YOU_GET[role] ?? WHAT_YOU_GET.porter}{" "}
        ข้อความไม่แสดง HN หรือข้อมูลผู้ป่วย ตั้งค่านี้จำแยกตามแต่ละเครื่อง
        {canSound && voice === "thai" && " · พบเสียงพูดภาษาไทยในเครื่องนี้"}
        {canSound &&
          voice === "none" &&
          " · เครื่องนี้ยังไม่มีเสียงพูดภาษาไทย จะได้ยินแค่เสียงติ๊ง (Windows: ตั้งค่า > เวลาและภาษา > เสียงพูด > เพิ่มเสียง เลือก Thai)"}
      </p>

      {msg && (
        <p
          className={`mt-2 rounded-2xl px-4 py-3 text-xs ${
            msg.type === "ok"
              ? "bg-tiffany-100/80 text-tiffany-600"
              : "bg-rose-100/80 text-rose-600"
          }`}
        >
          {msg.text}
        </p>
      )}
    </section>
  );
}