"use client";

import Link from "next/link";
import { useEffect, useState, useSyncExternalStore } from "react";
import { Volume2, VolumeX, Maximize, Minimize, MonitorCheck, X } from "lucide-react";
import {
  announce,
  getSoundEnabled,
  onSoundChange,
  setSoundEnabled,
  unlockAudio,
} from "@/lib/speech";

const noopSubscribe = () => () => {};

export default function BoardControls() {
  const soundOn = useSyncExternalStore(onSoundChange, getSoundEnabled, () => false);
  const wakeSupported = useSyncExternalStore(
    noopSubscribe,
    () => "wakeLock" in navigator,
    () => false
  );
  const fsSupported = useSyncExternalStore(
    noopSubscribe,
    () => !!document.fullscreenEnabled,
    () => false
  );

  const [awake, setAwake] = useState(false);
  const [full, setFull] = useState(false);

  // กันหน้าจอดับ (ขอใหม่ทุกครั้งที่กลับมาเห็นหน้านี้)
  useEffect(() => {
    if (!wakeSupported) return;

    let lock: WakeLockSentinel | null = null;
    let cancelled = false;

    const request = async () => {
      try {
        const l = await navigator.wakeLock.request("screen");
        if (cancelled) {
          void l.release();
          return;
        }
        lock = l;
        setAwake(true);
        l.addEventListener("release", () => setAwake(false));
      } catch {
        setAwake(false);
      }
    };

    void request();

    const onVisible = () => {
      if (document.visibilityState === "visible") void request();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisible);
      void lock?.release();
    };
  }, [wakeSupported]);

  // ติดตามสถานะเต็มจอ
  useEffect(() => {
    const onChange = () => setFull(!!document.fullscreenElement);
    document.addEventListener("fullscreenchange", onChange);
    return () => document.removeEventListener("fullscreenchange", onChange);
  }, []);

  function toggleSound() {
    const next = !soundOn;
    unlockAudio();
    setSoundEnabled(next);
    if (next) announce("เปิดเสียงแจ้งเตือนแล้วค่ะ");
  }

  async function toggleFull() {
    try {
      if (document.fullscreenElement) await document.exitFullscreen();
      else await document.documentElement.requestFullscreen();
    } catch {
      // เบราว์เซอร์ไม่อนุญาต ข้ามไป
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        onClick={toggleSound}
        aria-pressed={soundOn}
        className={`ios-press flex items-center gap-2 rounded-2xl px-5 py-3 text-base font-bold ${
          soundOn ? "tint-brand" : "bg-white/15 text-white ring-1 ring-white/30"
        }`}
      >
        {soundOn ? <Volume2 size={22} /> : <VolumeX size={22} />}
        เสียงประกาศ: {soundOn ? "เปิด" : "ปิด"}
      </button>

      <span
        className={`flex items-center gap-1.5 rounded-full px-3 py-2 text-xs font-semibold ${
          awake ? "bg-white/15 text-white" : "bg-amber-400/20 text-amber-200"
        }`}
      >
        <MonitorCheck size={16} />
        {!wakeSupported
          ? "เครื่องนี้กันหน้าจอดับไม่ได้ (ต้องใช้ HTTPS หรือ localhost)"
          : awake
            ? "หน้าจอจะไม่ดับ"
            : "ยังไม่ได้กันหน้าจอดับ"}
      </span>

      {fsSupported && (
        <button
          type="button"
          onClick={toggleFull}
          className="ios-press flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-2 text-xs font-semibold text-white ring-1 ring-white/30"
        >
          {full ? <Minimize size={16} /> : <Maximize size={16} />}
          {full ? "ออกจากเต็มจอ" : "เต็มจอ"}
        </button>
      )}

      <Link
        href="/"
        className="ios-press flex items-center gap-1.5 rounded-full bg-white/10 px-3 py-2 text-xs font-semibold text-white/80 ring-1 ring-white/20"
      >
        <X size={16} />
        ออกจากจอประกาศ
      </Link>
    </div>
  );
}