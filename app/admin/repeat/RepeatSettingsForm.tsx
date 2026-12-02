"use client";

import { useActionState } from "react";
import { Save } from "lucide-react";
import { PriorityBadge } from "@/components/badges";
import { saveRepeatSettings } from "./actions";

const KEYS = ["emergency", "urgent", "normal", "general"];

export default function RepeatSettingsForm({
  initial,
}: {
  initial: Record<string, number>;
}) {
  const [state, formAction, pending] = useActionState(saveRepeatSettings, undefined);

  return (
    <form action={formAction} className="space-y-4">
      <div className="ios-group enter">
        {KEYS.map((k) => (
          <label key={k} className="ios-row plain">
            <span className="w-28 shrink-0">
              <PriorityBadge priority={k} />
            </span>
            <span className="flex-1 text-sm text-navy-700">เรียกซ้ำทุก</span>
            <input
              name={k}
              type="number"
              inputMode="numeric"
              min={1}
              max={120}
              step={1}
              required
              defaultValue={initial[k]}
              className="glass-input w-20 rounded-xl px-3 py-2 text-center text-sm font-semibold"
            />
            <span className="text-sm text-navy-700">นาที</span>
          </label>
        ))}
      </div>

      {state?.error && (
        <p className="rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-2xl bg-tiffany-100/80 px-4 py-3 text-sm text-tiffany-600">
          {state.ok}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="tint-brand ios-press flex w-full items-center justify-center gap-2 rounded-2xl py-3.5 font-semibold disabled:opacity-60"
      >
        <Save size={18} />
        {pending ? "กำลังบันทึก..." : "บันทึก"}
      </button>
    </form>
  );
}