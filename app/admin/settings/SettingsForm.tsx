"use client";

import { useState, useTransition } from "react";
import { saveOverdueSettings } from "../actions";

const rows = [
  { key: "emergency", label: "ด่วนที่สุด", dot: "bg-red-500" },
  { key: "urgent", label: "ด่วน", dot: "bg-amber-300" },
  { key: "normal", label: "ปกติ", dot: "bg-emerald-500" },
  { key: "general", label: "ทั่วไป", dot: "bg-slate-300" },
];

export default function SettingsForm({
  initial,
}: {
  initial: Record<string, number>;
}) {
  const [values, setValues] = useState<Record<string, string>>(
    Object.fromEntries(rows.map((r) => [r.key, String(initial[r.key])]))
  );
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function save(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);

    const parsed: Record<string, number> = {};
    for (const r of rows) parsed[r.key] = Number(values[r.key]);

    startTransition(async () => {
      const res = await saveOverdueSettings(parsed);
      setMsg(
        res.error
          ? { type: "error", text: res.error }
          : { type: "ok", text: res.ok ?? "บันทึกแล้ว" }
      );
    });
  }

  return (
    <form onSubmit={save} className="enter glass space-y-4 rounded-3xl p-4">
      <p className="text-sm text-navy-700">
        งานที่ยัง &quot;รอรับงาน&quot; เกินเวลาที่ตั้งไว้ จะขึ้นเป็น &quot;รอเกินเวลา&quot;
        (หน่วยเป็นนาที ตั้งได้ 1-720)
      </p>

      {rows.map((r) => (
        <label key={r.key} className="flex items-center gap-3">
          <span className={`h-3 w-3 shrink-0 rounded-full ${r.dot}`} />
          <span className="flex-1 text-sm font-medium">{r.label}</span>
          <input
            type="number"
            inputMode="numeric"
            min={1}
            max={720}
            step={1}
            required
            value={values[r.key]}
            onChange={(e) =>
              setValues((v) => ({ ...v, [r.key]: e.target.value }))
            }
            className="glass-input w-24 rounded-xl px-3 py-2.5 text-right text-sm font-semibold"
          />
          <span className="w-8 text-xs text-navy-500">นาที</span>
        </label>
      ))}

      <p className="text-[11px] text-navy-500">
        มีผลกับงานที่สร้างหลังจากบันทึก งานที่สร้างไปแล้วคงกำหนดเวลาเดิม
      </p>

      {msg && (
        <p
          className={`rounded-2xl px-4 py-3 text-sm ${
            msg.type === "ok"
              ? "bg-tiffany-100/80 text-tiffany-600"
              : "bg-rose-100/80 text-rose-600"
          }`}
        >
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="glass-tiffany glass-press glass-sheen w-full rounded-2xl py-3 font-semibold disabled:opacity-60"
      >
        {pending ? "กำลังบันทึก..." : "บันทึก"}
      </button>
    </form>
  );
}