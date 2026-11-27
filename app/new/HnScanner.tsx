"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { Camera, X } from "lucide-react";
import { cleanHn, isValidHn, HN_RULE_TEXT } from "@/lib/hn";

export default function HnScanner({
  onDetected,
  onClose,
}: {
  onDetected: (text: string) => void;
  onClose: () => void;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const doneRef = useRef(false);
  const onDetectedRef = useRef(onDetected);
  const [error, setError] = useState<string | null>(null);
  const [hint, setHint] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    onDetectedRef.current = onDetected;
  });

  // เปิดกล้องสดแล้วสแกนต่อเนื่อง
  useEffect(() => {
    let controls: { stop: () => void } | undefined;
    let cancelled = false;

    async function start() {
      try {
        if (!navigator.mediaDevices?.getUserMedia) {
          setError(
            "เปิดกล้องสดไม่ได้ (ต้องใช้ผ่าน HTTPS หรือ localhost) ใช้ปุ่ม “ถ่ายรูปบาร์โค้ดแทน” ด้านล่างได้"
          );
          return;
        }

        const [{ BrowserMultiFormatReader }, { BarcodeFormat, DecodeHintType }] =
          await Promise.all([import("@zxing/browser"), import("@zxing/library")]);

        const hints = new Map();
        hints.set(DecodeHintType.POSSIBLE_FORMATS, [
          BarcodeFormat.QR_CODE,
          BarcodeFormat.CODE_128,
          BarcodeFormat.CODE_39,
          BarcodeFormat.EAN_13,
          BarcodeFormat.EAN_8,
          BarcodeFormat.ITF,
          BarcodeFormat.DATA_MATRIX,
          BarcodeFormat.PDF_417,
        ]);
        hints.set(DecodeHintType.TRY_HARDER, true);

        const reader = new BrowserMultiFormatReader(hints);
        const c = await reader.decodeFromConstraints(
          { video: { facingMode: { ideal: "environment" } } },
          videoRef.current!,
          (result) => {
            if (!result || doneRef.current) return;

            const text = cleanHn(result.getText());
            if (isValidHn(text)) {
              doneRef.current = true;
              navigator.vibrate?.(60);
              onDetectedRef.current(text);
            } else {
              // อ่านได้ แต่ไม่ใช่รูปแบบ HN: ไม่รับ และสแกนต่อ
              setHint(
                `สแกนได้ แต่ไม่ใช่ HN (${HN_RULE_TEXT}) กรุณาสแกนบาร์โค้ด HN ที่ใบ OPD`
              );
            }
          }
        );

        if (cancelled) {
          c.stop();
        } else {
          controls = c;
        }
      } catch (e) {
        const name = e instanceof Error ? e.name : "";
        if (name === "NotAllowedError") {
          setError(
            "ยังไม่ได้อนุญาตให้ใช้กล้อง กรุณากดอนุญาตที่เบราว์เซอร์ หรือใช้ปุ่มถ่ายรูปด้านล่าง"
          );
        } else if (name === "NotFoundError") {
          setError("ไม่พบกล้องในอุปกรณ์นี้ ใช้ปุ่มถ่ายรูปด้านล่างหรือพิมพ์ HN เอง");
        } else {
          setError("เปิดกล้องไม่สำเร็จ ใช้ปุ่มถ่ายรูปด้านล่างหรือพิมพ์ HN เอง");
        }
      }
    }

    start();

    return () => {
      cancelled = true;
      controls?.stop();
    };
  }, []);

  // สำรอง: ถ่ายรูปหรือเลือกรูปแล้วอ่านบาร์โค้ดจากรูป
  async function handleFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    setBusy(true);
    setError(null);
    setHint(null);
    const url = URL.createObjectURL(file);
    try {
      const { BrowserMultiFormatReader } = await import("@zxing/browser");
      const result = await new BrowserMultiFormatReader().decodeFromImageUrl(url);
      const text = cleanHn(result.getText());

      if (isValidHn(text)) {
        if (!doneRef.current) {
          doneRef.current = true;
          onDetectedRef.current(text);
        }
      } else {
        setError(
          `อ่านบาร์โค้ดได้ แต่ไม่ใช่ HN (${HN_RULE_TEXT}) กรุณาถ่ายบาร์โค้ด HN ที่ใบ OPD`
        );
      }
    } catch {
      setError(
        "อ่านบาร์โค้ดจากรูปไม่ได้ ลองถ่ายให้ใกล้และชัดขึ้น หรือพิมพ์ HN เอง"
      );
    } finally {
      URL.revokeObjectURL(url);
      setBusy(false);
    }
  }

  return createPortal(
    <div className="fixed inset-0 z-[60] flex items-center justify-center bg-navy-900/60 p-4 backdrop-blur-md">
      <div className="enter glass w-full max-w-md rounded-[2rem] p-4">
        <div className="mb-3 flex items-center justify-between px-1">
          <h2 className="font-semibold">สแกน HN</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="ปิด"
            className="glass glass-press flex h-9 w-9 items-center justify-center rounded-full"
          >
            <X size={18} />
          </button>
        </div>

        <div className="relative aspect-[3/4] overflow-hidden rounded-3xl bg-navy-900">
          <video
            ref={videoRef}
            playsInline
            muted
            className="h-full w-full object-cover"
          />
          <div className="pointer-events-none absolute inset-8 rounded-2xl border-2 border-white/80" />
          <div className="scanline pointer-events-none absolute inset-x-8 h-0.5 bg-tiffany-400 shadow-[0_0_12px_2px_rgba(60,207,203,0.9)]" />
        </div>

        {error ? (
          <p className="mt-3 rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600">
            {error}
          </p>
        ) : hint ? (
          <p className="mt-3 rounded-2xl bg-amber-100/90 px-4 py-3 text-sm text-amber-800">
            {hint}
          </p>
        ) : (
          <p className="mt-3 text-center text-sm text-navy-500">
            เล็งบาร์โค้ด HN ที่ใบ OPD ให้อยู่ในกรอบ
          </p>
        )}

        <label className="glass-navy glass-press glass-sheen mt-3 flex cursor-pointer items-center justify-center gap-2 rounded-2xl py-3 font-semibold">
          <Camera size={20} />
          {busy ? "กำลังอ่านรูป..." : "ถ่ายรูปบาร์โค้ดแทน"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            onChange={handleFile}
            className="sr-only"
          />
        </label>
      </div>
    </div>,
    document.body
  );
}