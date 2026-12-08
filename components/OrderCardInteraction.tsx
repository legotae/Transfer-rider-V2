"use client";

import { useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from "react";
import JobDetailsSheet, { type HistoryEvent } from "@/components/JobDetailsSheet";
import type { Job } from "@/lib/jobs";

const INTERACTIVE_SELECTOR =
  "button, a, input, select, textarea, summary, [role='button']";

export default function OrderCardInteraction({
  job,
  events,
  className,
  style,
  children,
}: {
  job: Job;
  events: HistoryEvent[];
  className: string;
  style?: CSSProperties;
  children: ReactNode;
}) {
  const [open, setOpen] = useState(false);

  function isInteractiveTarget(target: EventTarget | null) {
    return target instanceof Element && !!target.closest(INTERACTIVE_SELECTOR);
  }

  function handleClick(event: MouseEvent<HTMLLIElement>) {
    if (!isInteractiveTarget(event.target)) setOpen(true);
  }

  function handleKeyDown(event: KeyboardEvent<HTMLLIElement>) {
    if (
      event.target !== event.currentTarget ||
      isInteractiveTarget(event.target) ||
      (event.key !== "Enter" && event.key !== " ")
    ) {
      return;
    }

    event.preventDefault();
    setOpen(true);
  }

  return (
    <>
      <li
        className={`${className} cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tiffany-600`}
        style={style}
        tabIndex={0}
        aria-label={`ดูรายละเอียดออร์เดอร์ ${job.job_no}`}
        onClick={handleClick}
        onKeyDown={handleKeyDown}
      >
        {children}
        <p className="mt-2 text-right text-[11px] font-medium text-tiffany-600">
          แตะเพื่อดูรายละเอียด
        </p>
      </li>
      {open && (
        <JobDetailsSheet
          job={job}
          events={events}
          onClose={() => setOpen(false)}
        />
      )}
    </>
  );
}
