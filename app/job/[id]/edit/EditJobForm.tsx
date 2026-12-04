"use client";

import Link from "next/link";
import { useCallback, useState, useActionState } from "react";
import { ScanLine, Save } from "lucide-react";
import { updateJob } from "@/app/job-actions";
import HnScanner from "@/app/new/HnScanner";
import SearchSelect from "@/components/SearchSelect";
import { HN_MAX_LENGTH } from "@/lib/hn";
import { priorityOptions, equipmentOptions } from "@/lib/job-options";

type Location = { id: number; name: string };

type EditableJob = {
  id: string;
  patient_ref: string | null;
  to_location_id: number | null;
  priority: string;
  equipment: string;
  note: string | null;
};

export default function EditJobForm({
  job,
  locations,
  action,
  backHref,
}: {
  job: EditableJob;
  locations: Location[];
  action?: typeof updateJob;
  backHref?: string;
}) {
  const [state, formAction, pending] = useActionState(
    action ?? updateJob,
    undefined
  );

  const [hn, setHn] = useState(job.patient_ref ?? "");
  const [to, setTo] = useState(job.to_location_id ? String(job.to_location_id) : "");
  const [priority, setPriority] = useState(job.priority);
  const [equipment, setEquipment] = useState(job.equipment);
  const [note, setNote] = useState(job.note ?? "");
  const [scanning, setScanning] = useState(false);

  const handleDetected = useCallback((text: string) => {
    setHn(text.trim());
    setScanning(false);
  }, []);

  return (
    <form action={formAction} className="space-y-4 px-4">
      <input type="hidden" name="job_id" value={job.id} />

      <div className="enter glass space-y-5 rounded-4x p-5">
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
              onChange={(e) => setHn(e.target.value.replace(/\D/g, ""))}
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
            className={`mt-1.5 px-1 text-xs ${hn.length > HN_MAX_LENGTH
                ? "font-medium text-rose-500"
                : "text-navy-500"
              }`}
          >
            {hn.length > HN_MAX_LENGTH
              ? `ยาวเกิน ${HN_MAX_LENGTH} หลัก อาจไม่ใช่ HN กรุณาตรวจอีกครั้ง`
              : "ตรวจ HN ให้ตรงกับผู้ป่วยก่อนบันทึกทุกครั้ง"}
          </p>
        </div>

        {/* จุดส่ง */}
        <div>
          <label htmlFor="to" className="mb-1.5 block text-sm font-medium">
            จุดส่ง
          </label>
          <SearchSelect
            id="to"
            name="to_location_id"
            options={locations.map((l) => ({ value: String(l.id), label: l.name }))}
            value={to}
            onChange={setTo}
            placeholder="พิมพ์เพื่อค้นหาจุดส่ง..."
          />
        </div>

        {/* ความเร่งด่วน */}
        <div>
          <p className="mb-1.5 text-sm font-medium">ความเร่งด่วน</p>
          <div className="grid grid-cols-2 gap-2">
            {priorityOptions.map((p) => (
              <label key={p.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="priority"
                  value={p.value}
                  checked={priority === p.value}
                  onChange={() => setPriority(p.value)}
                  onClick={() => {
                    if (priority === p.value) setPriority("");
                  }}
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
            {equipmentOptions.map((e) => (
              <label key={e.value} className="cursor-pointer">
                <input
                  type="radio"
                  name="equipment"
                  value={e.value}
                  checked={equipment === e.value}
                  onChange={() => setEquipment(e.value)}
                  onClick={() => {
                    if (equipment === e.value) setEquipment("");
                  }}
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
        <Save size={20} />
        {pending ? "กำลังบันทึก..." : "บันทึกการแก้ไข"}
      </button>

      <Link
        href={backHref ?? "/"}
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