"use client";

import { useState, useTransition } from "react";
import { Plus, Trash2 } from "lucide-react";
import BottomSheet from "@/components/BottomSheet";
import IosSwitch from "@/components/IosSwitch";
import type { ExtraCategory, ExtraType } from "@/lib/extra";
import { createExtraType, updateExtraType, deleteExtraType } from "./actions";

type Msg = { type: "ok" | "error"; text: string } | null;

const CATS: { value: ExtraCategory; label: string }[] = [
  { value: "instant", label: "บันทึกเลย" },
  { value: "timed", label: "จับเวลา (เริ่ม-จบงาน)" },
];

const inputClass = "glass-input w-full rounded-xl px-3 py-2.5 text-sm";

function CategoryPick({
  value,
  onChange,
}: {
  value: ExtraCategory;
  onChange: (v: ExtraCategory) => void;
}) {
  return (
    <div className="flex rounded-xl bg-navy-900/7 p-1">
      {CATS.map((c) => (
        <button
          key={c.value}
          type="button"
          onClick={() => onChange(c.value)}
          className={`flex-1 rounded-lg py-2 text-xs font-semibold transition-all duration-300 ${
            value === c.value ? "bg-white text-navy-900 shadow-sm" : "text-navy-500"
          }`}
        >
          {c.label}
        </button>
      ))}
    </div>
  );
}

function Row({ t, onMsg }: { t: ExtraType; onMsg: (m: Msg) => void }) {
  const [label, setLabel] = useState(t.label);
  const [category, setCategory] = useState<ExtraCategory>(t.category);
  const [hn, setHn] = useState(t.hnRequired);
  const [sort, setSort] = useState(String(t.sortOrder));
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [sheetError, setSheetError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  const changed =
    label.trim() !== t.label ||
    category !== t.category ||
    hn !== t.hnRequired ||
    Number(sort) !== t.sortOrder;

  function run(fn: () => Promise<{ error?: string; ok?: string }>) {
    onMsg(null);
    startTransition(async () => {
      const res = await fn();
      onMsg(
        res.error
          ? { type: "error", text: res.error }
          : { type: "ok", text: res.ok ?? "บันทึกแล้ว" }
      );
    });
  }

  function save() {
    run(() =>
      updateExtraType(t.value, {
        label,
        category,
        hnRequired: hn,
        active: t.isActive,
        sort: Number(sort),
      })
    );
  }

  function toggleActive() {
    run(() =>
      updateExtraType(t.value, {
        label: t.label,
        category: t.category,
        hnRequired: t.hnRequired,
        active: !t.isActive,
        sort: t.sortOrder,
      })
    );
  }

  function doDelete(close: () => void) {
    setSheetError(null);
    startTransition(async () => {
      const res = await deleteExtraType(t.value);
      if (res.error) {
        setSheetError(res.error);
        return;
      }
      onMsg({ type: "ok", text: res.ok ?? "ลบแล้ว" });
      close();
    });
  }

  return (
    <li className={`ios-card space-y-3 p-4 ${t.isActive ? "" : "opacity-75"}`}>
      <input
        value={label}
        onChange={(e) => setLabel(e.target.value)}
        maxLength={40}
        className={inputClass}
        aria-label="ชื่อรายการ"
      />

      <CategoryPick value={category} onChange={setCategory} />

      <div className="flex items-center justify-between gap-3">
        <span className="text-sm text-navy-700">บังคับกรอก HN</span>
        <IosSwitch checked={hn} onChange={setHn} label="บังคับกรอก HN" />
      </div>

      <div className="flex items-center justify-between gap-3">
        <label htmlFor={`sort-${t.value}`} className="text-sm text-navy-700">
          ลำดับแสดง (เลขน้อยอยู่ก่อน)
        </label>
        <input
          id={`sort-${t.value}`}
          type="number"
          inputMode="numeric"
          value={sort}
          onChange={(e) => setSort(e.target.value)}
          className="glass-input w-24 rounded-xl px-3 py-2 text-center text-sm"
        />
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {changed && (
          <button
            type="button"
            disabled={pending}
            onClick={save}
            className="tint-ink ios-press rounded-xl px-4 py-2 text-sm font-semibold disabled:opacity-60"
          >
            บันทึก
          </button>
        )}
        <button
          type="button"
          disabled={pending}
          onClick={toggleActive}
          className={`text-xs font-semibold ${
            t.isActive ? "text-amber-700" : "text-tiffany-600"
          }`}
        >
          {t.isActive ? "ซ่อนจากพนักงานเปล" : "แสดงให้พนักงานเปลเลือกอีกครั้ง"}
        </button>
        <button
          type="button"
          onClick={() => {
            setSheetError(null);
            setConfirmDelete(true);
          }}
          className="ml-auto flex items-center gap-1 text-xs font-semibold text-rose-600"
        >
          <Trash2 size={14} />
          ลบ
        </button>
      </div>

      {confirmDelete && (
        <BottomSheet
          title={`ลบรายการ "${t.label}" ?`}
          onClose={() => setConfirmDelete(false)}
        >
          {(close) => (
            <div>
              <div className="mx-auto mt-1 flex h-14 w-14 items-center justify-center rounded-full bg-rose-100 text-rose-600">
                <Trash2 size={28} />
              </div>
              <p className="mt-3 text-center text-sm text-navy-500">
                ลบได้เฉพาะรายการที่ยังไม่เคยมีใครบันทึกงาน ถ้ามีประวัติแล้ว ระบบจะไม่ให้ลบ
                ให้กด &quot;ซ่อน&quot; แทน
              </p>

              {sheetError && (
                <p className="mt-3 rounded-xl bg-rose-100/80 px-3 py-2 text-center text-xs text-rose-600">
                  {sheetError}
                </p>
              )}

              <div className="mt-5 space-y-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => doDelete(close)}
                  className="glass-rose ios-press w-full rounded-2xl py-3.5 font-semibold disabled:opacity-60"
                >
                  {pending ? "กำลังทำ..." : "ยืนยันลบ"}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={close}
                  className="ios-card ios-press w-full py-3.5 font-semibold text-navy-700"
                >
                  ไม่ลบ
                </button>
              </div>
            </div>
          )}
        </BottomSheet>
      )}
    </li>
  );
}

export default function ExtraTypeManager({ types }: { types: ExtraType[] }) {
  const [newLabel, setNewLabel] = useState("");
  const [newCat, setNewCat] = useState<ExtraCategory>("instant");
  const [newHn, setNewHn] = useState(true);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();

  const shown = types.filter((t) => t.isActive);
  const hidden = types.filter((t) => !t.isActive);

  function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await createExtraType(newLabel, newCat, newHn);
      if (res.error) {
        setMsg({ type: "error", text: res.error });
      } else {
        setMsg({ type: "ok", text: res.ok ?? "เพิ่มแล้ว" });
        setNewLabel("");
      }
    });
  }

  return (
    <div className="space-y-5">
      <form onSubmit={add} className="enter ios-card space-y-3 p-4">
        <p className="text-sm font-semibold">เพิ่มรายการงานเสริมใหม่ (เช่น ถูพื้น)</p>

        <input
          value={newLabel}
          onChange={(e) => setNewLabel(e.target.value)}
          required
          maxLength={40}
          placeholder="ชื่อรายการ"
          className={inputClass}
        />

        <CategoryPick value={newCat} onChange={setNewCat} />

        <div className="flex items-center justify-between gap-3">
          <span className="text-sm text-navy-700">บังคับกรอก HN</span>
          <IosSwitch checked={newHn} onChange={setNewHn} label="บังคับกรอก HN" />
        </div>

        <button
          type="submit"
          disabled={pending}
          className="tint-brand ios-press flex w-full items-center justify-center gap-1.5 rounded-xl py-3 text-sm font-semibold disabled:opacity-60"
        >
          <Plus size={16} />
          เพิ่มรายการ
        </button>
      </form>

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

      <section>
        <h2 className="mb-2 px-1 text-sm font-semibold text-navy-500">
          แสดงอยู่ · {shown.length}
        </h2>
        {shown.length === 0 ? (
          <p className="ios-card p-4 text-center text-sm text-navy-500">
            ยังไม่มีรายการที่แสดงอยู่
          </p>
        ) : (
          <ul className="space-y-3">
            {shown.map((t) => (
              <Row key={t.value} t={t} onMsg={setMsg} />
            ))}
          </ul>
        )}
      </section>

      {hidden.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-navy-500">
            ซ่อนอยู่ · {hidden.length}
          </h2>
          <ul className="space-y-3">
            {hidden.map((t) => (
              <Row key={t.value} t={t} onMsg={setMsg} />
            ))}
          </ul>
        </section>
      )}

      <p className="px-1 text-[11px] text-navy-500">
        เปลี่ยนแบบ จับเวลา/บันทึกเลย ได้เฉพาะรายการที่ยังไม่เคยมีใครบันทึก
        ส่วนรายการที่ซ่อนจะไม่ขึ้นในฟอร์มของพนักงานเปล แต่ประวัติและรายงานเก่ายังแสดงชื่อปกติ
      </p>
    </div>
  );
}