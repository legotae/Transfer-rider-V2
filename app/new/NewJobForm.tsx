"use client";

import Link from "next/link";
import { useCallback, useRef, useState, useActionState } from "react";
import { flushSync } from "react-dom";
import { MapPin, ScanLine, Send, TriangleAlert } from "lucide-react";
import { createJob } from "./actions";
import HnScanner from "./HnScanner";
import { HN_MAX_LENGTH } from "@/lib/hn";
import { statusLabel, formatTime } from "@/lib/jobs";

type Location = { id: number; name: string };

const priorities = [
  {
    value: "emergency",
    label: "ด่วนที่สุด",
    idle: "bg-red-100/80 text-red-700",
    on: "peer-checked:bg-red-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-red-500/40",
  },
  {
    value: "urgent",
    label: "ด่วน",
    idle: "bg-amber-100/80 text-amber-800",
    on: "peer-checked:bg-amber-300 peer-checked:text-amber-950 peer-checked:shadow-lg peer-checked:shadow-amber-400/40",
  },
  {
    value: "normal",
    label: "ปกติ",
    idle: "bg-emerald-100/80 text-emerald-700",
    on: "peer-checked:bg-emerald-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-emerald-500/40",
  },
  {
    value: "general",
    label: "ทั่วไป",
    idle: "bg-slate-100/80 text-slate-500",
    on: "peer-checked:bg-slate-300 peer-checked:text-slate-800 peer-checked:shadow-lg peer-checked:shadow-slate-400/40",
  },
];

const equipments = [
  {
    value: "stretcher",
    label: "เปลนอน",
    idle: "bg-white/55 text-navy-700",
    on: "peer-checked:bg-navy-700 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-navy-900/30",
  },
  {
    value: "oxygen_stretcher",
    label: "เปลนอน + ออกซิเจน",
    idle: "bg-tiffany-100/70 text-tiffany-600",
    on: "peer-checked:bg-tiffany-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-tiffany-600/40",
  },
  {
    value: "wheelchair",
    label: "รถนั่ง",
    idle: "bg-white/55 text-navy-700",
    on: "peer-checked:bg-navy-700 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-navy-900/30",
  },
  {
    value: "oxygen_wheelchair",
    label: "รถนั่ง + ออกซิเจน",
    idle: "bg-tiffany-100/70 text-tiffany-600",
    on: "peer-checked:bg-tiffany-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-tiffany-600/40",
  },
];

export default function NewJobForm({
  senderName,
  locations,
}: {
  senderName: string;
  locations: Location[];
}) {
  const [state, formAction, pending] = useActionState(createJob, undefined);
  const formRef = useRef<HTMLFormElement>(null);

  // เก็บค่าในฟอร์มไว้ในตัวแปร เพื่อไม่ให้หายถ้าส่งไม่ผ่าน
  const [hn, setHn] = useState("");
  const [to, setTo] = useState("");
  const [priority, setPriority] = useState("normal");
  const [equipment, setEquipment] = useState("stretcher");
  const [note, setNote] = useState("");
  const [scanning, setScanning] = useState(false);
  const [confirmDup, setConfirmDup] = useState(false);

  // ทุกครั้งที่ HN เปลี่ยน ให้ล้างการยืนยันส่งซ้ำของ HN เดิม
  const changeHn = useCallback((value: string) => {
    setHn(value);
    setConfirmDup(false);
  }, []);

  const handleDetected = useCallback(
    (text: string) => {
      changeHn(text.trim());
      setScanning(false);
    },
    [changeHn]
  );

  // แสดงกล่องเตือนเมื่อเซิร์ฟเวอร์พบ HN ซ้ำ และ HN ในช่องยังเป็นตัวเดิม
  const duplicates = state?.duplicates ?? [];
  const showDup = duplicates.length > 0 && state?.hn === hn && !confirmDup;

  function confirmSend() {
    flushSync(() => setConfirmDup(true));
    formRef.current?.requestSubmit();
  }

  return (
    <form ref={formRef} action={formAction} className="space-y-4 px-4">
      <input
        type="hidden"
        name="confirm_duplicate"
        value={confirmDup ? "1" : "0"}
      />

      <div className="enter glass space-y-5 rounded-[2rem] p-5">
        {/* จุดรับ = ชื่อบัญชีที่ล็อกอิน */}
        <div className="flex items-center gap-3 rounded-2xl border border-white/70 bg-white/50 px-4 py-3">
          <span className="glass-tiffany flex h-10 w-10 shrink-0 items-center justify-center rounded-xl">
            <MapPin size={20} />
          </span>
          <div className="min-w-0">
            <p className="text-xs text-navy-500">จุดรับ (ผู้ส่งงาน)</p>
            {senderName ? (
              <p className="truncate font-semibold">{senderName}</p>
            ) : (
              <p className="text-sm font-medium text-rose-500">
                ยังไม่ได้ตั้งชื่อบัญชี กรุณาแจ้งแอดมิน
              </p>
            )}
          </div>
        </div>

        {/* HN */}
        <div>
          <label htmlFor="patient_ref" className="mb-1.5 block text-sm font-medium">
            HN ผู้ป่วย
          </label>
          <div className="relative">
            <input
              id="patient_ref"
              name="patient_ref"
              value={hn}
              onChange={(e) => changeHn(e.target.value.replace(/\D/g, ""))}
              required
              inputMode="numeric"
              maxLength={20}
              autoComplete="off"
              placeholder="เช่น 0012345"
              className="glass-input w-full rounded-2xl py-3.5 pl-4 pr-16 text-lg font-semibold tracking-wide"
            />
            <button
              type="button"
              onClick={() => setScanning(true)}
              aria-label="สแกน QR หรือบาร์โค้ด"
              className="glass-navy glass-press absolute right-1.5 top-1/2 flex h-11 w-11 -translate-y-1/2 items-center justify-center rounded-xl"
            >
              <ScanLine size={22} />
            </button>
          </div>
          <p
            className={`mt-1.5 px-1 text-xs ${
              hn.length > HN_MAX_LENGTH
                ? "font-medium text-rose-500"
                : "text-navy-500"
            }`}
          >
            {hn.length > HN_MAX_LENGTH
              ? `ยาวเกิน ${HN_MAX_LENGTH} หลัก อาจไม่ใช่ HN (เช่น เป็นเลข AN) กรุณาตรวจอีกครั้ง`
              : "ตรวจ HN ให้ตรงกับผู้ป่วยก่อนส่งงานทุกครั้ง (ไม่ต้องใส่ชื่อผู้ป่วย)"}
          </p>

          {/* คำเตือน HN ซ้ำกับงานที่ยังไม่จบ */}
          {showDup && (
            <div className="enter mt-3 rounded-2xl border border-amber-300/70 bg-amber-100/85 p-4 text-amber-900">
              <div className="flex items-start gap-2.5">
                <TriangleAlert size={20} className="mt-0.5 shrink-0" />
                <div className="min-w-0">
                  <p className="font-semibold">HN นี้มีงานค้างอยู่แล้ว</p>
                  <ul className="mt-1.5 space-y-1 text-xs">
                    {duplicates.map((d) => (
                      <li key={d.job_no}>
                        <span className="font-semibold">{d.job_no}</span> ·{" "}
                        {statusLabel[d.status] ?? d.status} · ส่งโดย {d.sender} ·{" "}
                        {formatTime(d.created_at)} น.
                      </li>
                    ))}
                  </ul>
                  <p className="mt-2 text-xs">
                    ถ้าส่งซ้ำ อาจมีเปลไปรับผู้ป่วยคนเดียวกันสองคัน
                  </p>
                </div>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => document.getElementById("patient_ref")?.focus()}
                  className="glass glass-press rounded-xl py-2.5 text-sm font-semibold text-navy-700"
                >
                  ตรวจ HN อีกครั้ง
                </button>
                <button
                  type="button"
                  onClick={confirmSend}
                  disabled={pending}
                  className="glass-rose glass-press rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
                >
                  ยืนยันส่งซ้ำ
                </button>
              </div>
            </div>
          )}
        </div>

        {/* จุดส่ง */}
        <div>
          <label htmlFor="to" className="mb-1.5 block text-sm font-medium">
            จุดส่ง
          </label>
          <select
            id="to"
            name="to_location_id"
            required
            value={to}
            onChange={(e) => setTo(e.target.value)}
            className="glass-input w-full rounded-2xl px-4 py-3.5"
          >
            <option value="" disabled>
              เลือกจุดส่ง...
            </option>
            {locations.map((l) => (
              <option key={l.id} value={l.id}>
                {l.name}
              </option>
            ))}
          </select>
        </div>

        {/* ความเร่งด่วน */}
        <div>
          <p className="mb-1.5 text-sm font-medium">ความเร่งด่วน</p>
          <div className="grid grid-cols-2 gap-2">
            {priorities.map((p) => (
              <label key={p.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="priority"
                  value={p.value}
                  checked={priority === p.value}
                  onChange={() => setPriority(p.value)}
                  className="peer sr-only"
                />
                <span
                  className={`chip-choice block rounded-2xl border border-white/70 py-3.5 text-center text-sm font-semibold peer-checked:scale-[1.03] peer-focus-visible:ring-2 peer-focus-visible:ring-tiffany-500 ${p.idle} ${p.on}`}
                >
                  {p.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* อุปกรณ์ */}
        <div>
          <p className="mb-1.5 text-sm font-medium">อุปกรณ์</p>
          <div className="grid grid-cols-2 gap-2">
            {equipments.map((e) => (
              <label key={e.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="equipment"
                  value={e.value}
                  checked={equipment === e.value}
                  onChange={() => setEquipment(e.value)}
                  className="peer sr-only"
                />
                <span
                  className={`chip-choice block rounded-2xl border border-white/70 px-2 py-3.5 text-center text-sm font-semibold peer-checked:scale-[1.03] peer-focus-visible:ring-2 peer-focus-visible:ring-tiffany-500 ${e.idle} ${e.on}`}
                >
                  {e.label}
                </span>
              </label>
            ))}
          </div>
        </div>

        {/* หมายเหตุ */}
        <div>
          <label htmlFor="note" className="mb-1.5 block text-sm font-medium">
            หมายเหตุ
          </label>
          <textarea
            id="note"
            name="note"
            rows={3}
            maxLength={500}
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="เช่น ผู้ป่วยแขนเจ็บ ขอเปลที่มีราวกั้น"
            className="glass-input w-full rounded-2xl px-4 py-3"
          />
        </div>
      </div>

      {state?.error && (
        <p className="rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="glass-tiffany glass-press glass-sheen flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold disabled:opacity-60"
      >
        <Send size={20} />
        {pending ? "กำลังส่งงาน..." : "ส่งงานเปล"}
      </button>

      <Link
        href="/"
        className="glass glass-press block rounded-2xl py-3.5 text-center font-medium text-navy-500"
      >
        ยกเลิก
      </Link>

      {scanning && (
        <HnScanner
          onDetected={handleDetected}
          onClose={() => setScanning(false)}
        />
      )}
    </form>
  );
}