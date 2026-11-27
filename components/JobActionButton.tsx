"use client";

import { useActionState } from "react";
import { advanceJob } from "@/app/job-actions";

export default function JobActionButton({
  jobId,
  to,
  label,
  tone,
}: {
  jobId: string;
  to: string;
  label: string;
  tone: string;
}) {
  const [state, formAction, pending] = useActionState(advanceJob, undefined);

  return (
    <form action={formAction} className="mt-3">
      <input type="hidden" name="job_id" value={jobId} />
      <input type="hidden" name="to" value={to} />

      <button
        type="submit"
        disabled={pending}
        className={`${tone} glass-press glass-sheen w-full rounded-2xl py-3 font-semibold disabled:opacity-60`}
      >
        {pending ? "กำลังบันทึก..." : label}
      </button>

      {state?.error && (
        <p className="mt-2 rounded-xl bg-rose-100/80 px-3 py-2 text-xs text-rose-600">
          {state.error}
        </p>
      )}
    </form>
  );
}