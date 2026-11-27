/* eslint-disable react-hooks/refs */
"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

// ใช้งาน: เรนเดอร์ <BottomSheet> เฉพาะตอนต้องการแสดง (เช่น {open && <BottomSheet ...>})
// ปุ่มปิดภายในให้เรียก close() ที่ได้จาก children เพื่อให้เลื่อนลงอย่างนุ่มนวล
export default function BottomSheet({
  title,
  onClose,
  dismissible = true,
  children,
}: {
  title?: string;
  onClose: () => void;
  dismissible?: boolean;
  children: (close: () => void) => React.ReactNode;
}) {
  const [closing, setClosing] = useState(false);
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startY = useRef<number | null>(null);
  const closedRef = useRef(false);
  const panelRef = useRef<HTMLDivElement>(null);

  function requestClose() {
    if (closedRef.current) return;
    closedRef.current = true;
    setClosing(true);
    // รออนิเมชันเลื่อนลงจบ (รวมกรณีที่ผู้ใช้ตั้งค่าลดการเคลื่อนไหว) แล้วค่อยถอดออก
    window.setTimeout(onClose, 320);
  }

  // กด Esc เพื่อปิด
  useEffect(() => {
    if (!dismissible) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") requestClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  });

  // ล็อกการเลื่อนของหน้าเบื้องหลัง และย้ายโฟกัสเข้าแผ่น
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();
    return () => {
      document.body.style.overflow = prev;
    };
  }, []);

  function onPointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (!dismissible) return;
    startY.current = e.clientY;
    setDragging(true);
    e.currentTarget.setPointerCapture(e.pointerId);
  }

  function onPointerMove(e: React.PointerEvent<HTMLDivElement>) {
    if (startY.current === null) return;
    setDragY(Math.max(0, e.clientY - startY.current));
  }

  function onPointerUp() {
    if (startY.current === null) return;
    startY.current = null;
    setDragging(false);
    if (dragY > 110) requestClose();
    else setDragY(0);
  }

  return createPortal(
    <div className="fixed inset-0 z-70" role="presentation">
      <div
        className={`sheet-backdrop absolute inset-0 bg-navy-900/35 backdrop-blur-[3px] ${
          closing ? "is-closing" : ""
        }`}
        onClick={() => {
          if (dismissible) requestClose();
        }}
      />

      <div className="pointer-events-none absolute inset-x-0 bottom-0 flex justify-center">
        <div
          ref={panelRef}
          role="dialog"
          aria-modal="true"
          aria-label={title}
          tabIndex={-1}
          className={`sheet-panel pointer-events-auto w-full max-w-lg rounded-4xl p-5 bg-white/95 shadow-2xl shadow-navy-900/30 outline-none backdrop-blur-xl ${
            closing ? "is-closing" : ""
          }`}
          style={{
            transform: dragY ? `translateY(${dragY}px)` : undefined,
            transition: dragging ? "none" : "transform 0.4s var(--spring)",
          }}
        >
          {/* ขีดจับ + หัวข้อ (ปัดลงเพื่อปิด) */}
          <div
            onPointerDown={onPointerDown}
            onPointerMove={onPointerMove}
            onPointerUp={onPointerUp}
            onPointerCancel={onPointerUp}
            className="touch-none select-none px-5 pt-2.5"
          >
            <div className="mx-auto h-1.5 w-10 rounded-full bg-navy-900/15" />
            {title && (
              <h2 className="px-1 pb-1 pt-3 text-center text-base font-semibold text-navy-900">
                {title}
              </h2>
            )}
          </div>

          <div className="max-h-[70dvh] overflow-y-auto px-5 pb-[max(1.25rem,env(safe-area-inset-bottom))] pt-2">
            {children(requestClose)}
          </div>
        </div>
      </div>
    </div>,
    document.body
  );
}