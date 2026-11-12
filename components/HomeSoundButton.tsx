"use client";

import { useSyncExternalStore } from "react";
import { Volume2, VolumeX } from "lucide-react";
import {
  announce,
  getSoundEnabled,
  onSoundChange,
  setSoundEnabled,
  unlockAudio,
} from "@/lib/speech";

export default function HomeSoundButton() {
  const enabled = useSyncExternalStore(onSoundChange, getSoundEnabled, () => false);

  function toggle() {
    const next = !enabled;
    unlockAudio();
    setSoundEnabled(next);
    if (next) announce("เปิดเสียงแจ้งเตือนแล้วค่ะ");
  }

  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={enabled}
      aria-label={enabled ? "ปิดเสียงแจ้งเตือน" : "เปิดเสียงแจ้งเตือน"}
      className="ios-press relative flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white/20 ring-1 ring-white/50 backdrop-blur-md"
    >
      {enabled ? <Volume2 size={20} /> : <VolumeX size={20} className="opacity-80" />}
      {enabled && (
        <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-white ring-2 ring-tiffany-500" />
      )}
    </button>
  );
}