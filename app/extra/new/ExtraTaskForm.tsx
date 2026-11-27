"use client";

import Link from "next/link";
import { useActionState, useCallback, useState } from "react";
import {
  CreditCard,
  FlaskConical,
  Trash2,
  Accessibility,
  HeartPulse,
  Siren,
  Wind,
  ClipboardList,
  Check,
  ScanLine,
  Play,
  Save,
  type LucideIcon,
} from "lucide-react";
import HnScanner from "@/app/new/HnScanner";
import { HN_MAX_LENGTH } from "@/lib/hn";
import type { ExtraCategory, ExtraType } from "@/lib/extra";
import { createExtraTask } from "../actions";

const VISUAL: Record<string, { Icon: LucideIcon; tone: string }> = {
  make_card: { Icon: CreditCard, tone: "bg-sky-500" },
  lab: { Icon: FlaskConical, tone: "bg-indigo-500" },
  trash: { Icon: Trash2, tone: "bg-slate-500" },
  restroom: { Icon: Accessibility, tone: "bg-tiffany-500" },
  cpr: { Icon: HeartPulse, tone: "bg-rose-500" },
  ems: { Icon: Siren, tone: "bg-indigo-500" },
  ambu: { Icon: Wind, tone: "bg-sky-500" },
};

const GROUPS: { value: ExtraCategory; label: string }[] = [
  { value: "instant", label: "บันทึกทันที" },
  { value: "timed", label: "จับเวลา (เริ่ม-จบงาน)" },
];

export default function ExtraTaskForm({ types }: { types: ExtraType[] }) {
  const [state, formAction, pending] = useActionState(createExtraTask, undefined);

  const [group, setGroup] = useState<ExtraCategory>("instant");
  const [type, setType] = useState("");
  const [hn, setHn] = useState("");
  const [scanning, setScanning] = useState(false);

  const list = types.filter((t) => t.category === group);
  const meta = types.find((t) => t.value === type);
  const hnRequired = meta ? meta.hnRequired : true;

  const handleDetected = useCallback((text: string) => {
    setHn(text.trim());
    setScanning(false);
  }, []);

  function changeGroup(g: ExtraCategory) {
    setGroup(g);
    setType("");
  }

  return (
    <form action={formAction} className="space-y-4 px-4">
      <input type="hidden" name="task_type" value={type} />

      {/* สลับหัวข้อ */}
      <div className="enter flex rounded-2xl bg-navy-900/7 p-1">
        {GROUPS.map((g) => (
          <button
            key={g.value}
            type="button"
            onClick={() => changeGroup(g.value)}
            className={`flex-1 rounded-xl py-2.5 text-sm font-semibold transition-all duration-300 ${
              group === g.value ? "bg-white text-navy-900 shadow-sm" : "text-navy-500"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      {/* เลือกรายการ */}
      <section className="enter" style={{ animationDelay: "60ms" }}>
        <h2 className="mb-1.5 px-4 text-xs font-semibold text-navy-500">
          เลือกรายการ
        </h2>
        <div className="ios-group">
          {list.map((t) => {
            const v = VISUAL[t.value] ?? { Icon: ClipboardList, tone: "bg-navy-500" };
            const selected = type === t.value;
            return (
              <button
                key={t.value}
                type="button"
                onClick={() => setType(t.value)}
                className="ios-row"
              >
                <span className={`ios-icon ${v.tone}`}>
                  <v.Icon size={18} />
                </span>
                <span className="flex-1 font-medium text-navy-900">{t.label}</span>
                {selected && (
                  <Check size={20} className="shrink-0 text-sky-500" strokeWidth={3} />
                )}
              </button>
            );
          })}
        </div>
      </section>

      {/* HN */}
      <section
        className="enter ios-card p-4"
        style={{ animationDelay: "120ms" }}
      >
        <label htmlFor="patient_ref" className="mb-1.5 block text-sm font-medium">
          HN ผู้ป่วย{" "}
          {!hnRequired && (
            <span className="text-xs font-normal text-navy-500">(ไม่บังคับ)</span>
          )}
        </label>
        <div className="relative">
          <input
            id="patient_ref"
            name="patient_ref"
            value={hn}
            onChange={(e) => setHn(e.target.value.replace(/\D/g, ""))}
            required={hnRequired}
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
            hn.length > HN_MAX_LENGTH ? "font-medium text-rose-500" : "text-navy-500"
          }`}
        >
          {hn.length > HN_MAX_LENGTH
            ? `ยาวเกิน ${HN_MAX_LENGTH} หลัก อาจไม่ใช่ HN กรุณาตรวจอีกครั้ง`
            : "ตรวจ HN ให้ตรงกับผู้ป่วยก่อนบันทึก (ไม่ต้องใส่ชื่อผู้ป่วย)"}
        </p>
      </section>

      {state?.error && (
        <p className="rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending || !type}
        className="tint-ios-blue ios-press flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold disabled:opacity-50"
      >
        {group === "instant" ? <Save size={20} /> : <Play size={20} />}
        {pending
          ? "กำลังบันทึก..."
          : group === "instant"
            ? "บันทึก"
            : "เริ่มงาน"}
      </button>

      <Link
        href="/"
        className="ios-card ios-press block py-3.5 text-center font-medium text-navy-500"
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