"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX, Play } from "lucide-react";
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

export default function SoundSettings() {
  const enabled = useSyncExternalStore(onSoundChange, getSoundEnabled, () => false);
  const voice = useSyncExternalStore<VoiceStatus>(
    onVoicesChange,
    getVoiceStatus,
    () => "unknown"
  );

  function toggle() {
    const next = !enabled;
    unlockAudio();
    setSoundEnabled(next);
    if (next) announce("เปิดเสียงแจ้งเตือนแล้วค่ะ");
  }

  function test() {
    unlockAudio();
    announce(newOrderText("ตึกหญิง"));
  }

  return (
    <div
      className="enter glass space-y-3 rounded-3xl p-4"
      style={{ animationDelay: "120ms" }}
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        {enabled ? <Volume2 size={16} /> : <VolumeX size={16} />}
        เสียงประกาศออร์เดอร์
      </p>

      <p className="text-xs text-navy-500">
        เมื่อมีออร์เดอร์ใหม่ ยกเลิก หรือถูกปล่อยคืน จะมีเสียงติ๊งและพูดชื่อตึก
        เสียงดังเฉพาะตอนเปิดแอปค้างไว้บนหน้าจอ (ล็อกหน้าจอหรือสลับแอปจะไม่ดัง)
        ตั้งค่านี้จำแยกตามแต่ละเครื่อง
      </p>

      {voice === "unknown" && (
        <p className="rounded-xl bg-white/70 px-3 py-2 text-xs text-navy-500">
          กำลังตรวจสอบเสียงพูดในเครื่องนี้...
        </p>
      )}

      {voice === "thai" && (
        <p className="rounded-xl bg-tiffany-100/80 px-3 py-2 text-xs text-tiffany-600">
          พบเสียงพูดภาษาไทยในเครื่องนี้
        </p>
      )}

      {voice === "none" && (
        <div className="space-y-1.5 rounded-xl bg-amber-100/85 px-3 py-2 text-xs text-amber-800">
          <p className="font-semibold">
            เครื่องนี้ยังไม่มีเสียงพูดภาษาไทย (จะได้ยินแค่เสียงติ๊ง)
          </p>
          <p>
            Windows: ตั้งค่า (Settings) &gt; เวลาและภาษา (Time &amp; language) &gt;
            เสียงพูด (Speech) &gt; จัดการเสียง (Manage voices) &gt; เพิ่มเสียง
            (Add voices) แล้วเลือก Thai จากนั้นปิดเบราว์เซอร์ทั้งหมดแล้วเปิดใหม่
          </p>
          <p>
            มือถือ: ติดตั้งเสียงภาษาไทยในตั้งค่าเครื่อง ส่วน Text-to-speech (Android)
            หรือ Spoken Content (iPhone) ชื่อเมนูต่างกันตามรุ่น
          </p>
        </div>
      )}

      <div className="grid grid-cols-2 gap-2">
        <button
          type="button"
          onClick={toggle}
          className={`glass-press rounded-2xl py-3 text-sm font-semibold ${
            enabled ? "glass-tiffany" : "glass-navy"
          }`}
        >
          {enabled ? "เปิดอยู่ (แตะเพื่อปิด)" : "เปิดเสียง"}
        </button>
        <button
          type="button"
          onClick={test}
          className="glass glass-press flex items-center justify-center gap-1.5 rounded-2xl py-3 text-sm font-semibold text-navy-700"
        >
          <Play size={15} />
          ทดสอบเสียง
        </button>
      </div>
    </div>
  );
}