"use client";

import { useState, useTransition } from "react";
import { Plus } from "lucide-react";
import { addLocation, renameLocation, setLocationActive } from "../actions";

type Loc = { id: number; name: string; is_active: boolean };
type Msg = { type: "ok" | "error"; text: string } | null;

const inputClass = "glass-input w-full rounded-xl px-3 py-2.5 text-sm";

function Row({ loc, onMsg }: { loc: Loc; onMsg: (m: Msg) => void }) {
  const [name, setName] = useState(loc.name);
  const [pending, startTransition] = useTransition();
  const changed = name.trim() !== loc.name;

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

  return (
    <li className={`ios-card p-3 ${loc.is_active ? "" : "opacity-70"}`}>
      <div className="flex gap-2">
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          maxLength={60}
          className={`${inputClass} min-w-0 flex-1`}
        />
        {changed && (
          <button
            type="button"
            disabled={pending}
            onClick={() => run(() => renameLocation(loc.id, name))}
            className="tint-ink ios-press shrink-0 rounded-xl px-4 text-sm font-semibold disabled:opacity-60"
          >
            บันทึก
          </button>
        )}
      </div>
      <button
        type="button"
        disabled={pending}
        onClick={() => run(() => setLocationActive(loc.id, !loc.is_active))}
        className={`mt-2 text-xs font-semibold ${
          loc.is_active ? "text-rose-600" : "text-tiffany-600"
        }`}
      >
        {loc.is_active ? "ซ่อนจากรายการเลือก" : "แสดงในรายการเลือกอีกครั้ง"}
      </button>
    </li>
  );
}

export default function LocationManager({ locations }: { locations: Loc[] }) {
  const [newName, setNewName] = useState("");
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();

  const shown = locations.filter((l) => l.is_active);
  const hidden = locations.filter((l) => !l.is_active);

  function add(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await addLocation(newName);
      if (res.error) {
        setMsg({ type: "error", text: res.error });
      } else {
        setMsg({ type: "ok", text: res.ok ?? "เพิ่มแล้ว" });
        setNewName("");
      }
    });
  }

  return (
    <div className="space-y-4">
      <form onSubmit={add} className="enter ios-card space-y-3 p-4">
        <p className="text-sm font-semibold">เพิ่มจุดส่งใหม่</p>
        <div className="flex gap-2">
          <input
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            required
            maxLength={60}
            placeholder="เช่น ห้องฉายรังสี"
            className={`${inputClass} min-w-0 flex-1`}
          />
          <button
            type="submit"
            disabled={pending}
            className="tint-sky ios-press flex shrink-0 items-center gap-1 rounded-xl px-4 text-sm font-semibold disabled:opacity-60"
          >
            <Plus size={16} />
            เพิ่ม
          </button>
        </div>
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
          จุดส่งที่แสดงอยู่ · {shown.length}
        </h2>
        {shown.length === 0 ? (
          <p className="ios-card p-4 text-center text-sm text-navy-500">
            ยังไม่มีจุดส่งที่แสดงอยู่
          </p>
        ) : (
          <ul className="space-y-2">
            {shown.map((l) => (
              <Row key={l.id} loc={l} onMsg={setMsg} />
            ))}
          </ul>
        )}
      </section>

      {/* ที่ซ่อนไว้ อยู่ข้างล่าง */}
      {hidden.length > 0 && (
        <section>
          <h2 className="mb-2 px-1 text-sm font-semibold text-navy-500">
            ซ่อนไว้ · {hidden.length}
          </h2>
          <ul className="space-y-2">
            {hidden.map((l) => (
              <Row key={l.id} loc={l} onMsg={setMsg} />
            ))}
          </ul>
        </section>
      )}

      <p className="px-1 text-[11px] text-navy-500">
        ไม่มีปุ่มลบ เพราะใบงานเก่าอ้างถึงจุดส่งเหล่านี้ ใช้ &quot;ซ่อน&quot; แทน
        ใบงานเก่ายังแสดงชื่อปกติ
      </p>
    </div>
  );
}