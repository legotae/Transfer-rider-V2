"use client";

import Link from "next/link";
import { useActionState, useEffect, useRef, useState } from "react";
import { Save } from "lucide-react";
import SearchSelect, { type SearchOption } from "@/components/SearchSelect";
import type { ExtraType } from "@/lib/extra";

type Action = (
  prev: { error?: string } | undefined,
  formData: FormData
) => Promise<{ error?: string }>;

export type ExtraInitial = {
  id: string;
  porter_id: string;
  task_type: string;
  patient_ref: string | null;
  started_local: string; // YYYY-MM-DDTHH:mm (เวลาไทย)
  ended_local: string; // ว่างได้
};

export default function ExtraAdminForm({
  action,
  porters,
  types,
  initial,
  backHref,
}: {
  action: Action;
  porters: SearchOption[];
  types: ExtraType[];
  initial?: ExtraInitial;
  backHref: string;
}) {
  const [state, formAction, pending] = useActionState(action, undefined);

  const [porter, setPorter] = useState(initial?.porter_id ?? "");
  const [type, setType] = useState(initial?.task_type ?? "");
  const [hn, setHn] = useState(initial?.patient_ref ?? "");
  const startedInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (initial || !startedInputRef.current) return;

    startedInputRef.current.value = new Date(
      Date.now() + 7 * 3600 * 1000
    )
      .toISOString()
      .slice(0, 16);
  }, [initial]);

  const typeOptions: SearchOption[] = types.map((t) => ({
    value: t.value,
    label: `${t.label} · ${t.category === "instant" ? "บันทึกทันที" : "จับเวลา"}${
      t.isActive ? "" : " (ซ่อนอยู่)"
    }`,
  }));

  const meta = types.find((t) => t.value === type);
  const timed = meta?.category === "timed";
  const hnRequired = meta ? meta.hnRequired : true;

  return (
    <form action={formAction} className="space-y-4 px-4">
      {initial && <input type="hidden" name="task_id" value={initial.id} />}

      <div className="enter ios-card space-y-5 p-5">
        <div>
          <label htmlFor="porter" className="mb-1.5 block text-sm font-medium">
            พนักงานเปล
          </label>
          <SearchSelect
            id="porter"
            name="porter_id"
            required
            options={porters}
            value={porter}
            onChange={setPorter}
            placeholder="พิมพ์ชื่อพนักงาน"
            invalidMessage="กรุณาเลือกพนักงานเปลจากรายการ"
          />
        </div>

        <div>
          <label htmlFor="type" className="mb-1.5 block text-sm font-medium">
            รายการ
          </label>
          <SearchSelect
            id="type"
            name="task_type"
            required
            options={typeOptions}
            value={type}
            onChange={setType}
            placeholder="เลือกรายการงานเสริม"
            invalidMessage="กรุณาเลือกรายการจากรายการ"
          />
        </div>

        <div>
          <label htmlFor="patient_ref" className="mb-1.5 block text-sm font-medium">
            HN{" "}
            {!hnRequired && (
              <span className="text-xs font-normal text-navy-500">(ไม่บังคับ)</span>
            )}
          </label>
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
            className="glass-input w-full rounded-2xl px-4 py-3.5 text-lg font-semibold tracking-wide"
          />
        </div>

        <div>
          <label htmlFor="started_at" className="mb-1.5 block text-sm font-medium">
            {timed ? "วันเวลาเริ่มงาน" : "วันเวลาที่บันทึก"}
          </label>
          <input
            ref={startedInputRef}
            id="started_at"
            name="started_at"
            type="datetime-local"
            required
            defaultValue={initial?.started_local ?? ""}
            className="glass-input w-full rounded-2xl px-4 py-3"
          />
        </div>

        {timed && (
          <div>
            <label htmlFor="ended_at" className="mb-1.5 block text-sm font-medium">
              วันเวลาจบงาน
            </label>
            <input
              id="ended_at"
              name="ended_at"
              type="datetime-local"
              defaultValue={initial?.ended_local ?? ""}
              className="glass-input w-full rounded-2xl px-4 py-3"
            />
            <p className="mt-1.5 px-1 text-xs text-navy-500">
              เว้นว่าง = งานนี้ยังกำลังทำอยู่ (พนักงานเปลกด &quot;จบงาน&quot; เองได้)
            </p>
          </div>
        )}
      </div>

      {state?.error && (
        <p className="rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="tint-brand ios-press flex w-full items-center justify-center gap-2 rounded-2xl py-4 text-lg font-semibold disabled:opacity-60"
      >
        <Save size={20} />
        {pending ? "กำลังบันทึก..." : initial ? "บันทึกการแก้ไข" : "เพิ่มรายการ"}
      </button>

      <Link
        href={backHref}
        className="ios-card ios-press block py-3.5 text-center font-medium text-navy-500"
      >
        ยกเลิก
      </Link>
    </form>
  );
}