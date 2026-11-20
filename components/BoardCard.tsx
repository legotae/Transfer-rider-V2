import { ArrowRight } from "lucide-react";
import { PriorityBadge, StatusBadge } from "@/components/badges";
import { type Job, equipmentLabel, formatTime } from "@/lib/jobs";

export default function BoardCard({ job }: { job: Job }) {
  return (
    <li className="enter rounded-3xl border border-white/15 bg-white/10 p-4 text-white shadow-xl shadow-navy-950/10 backdrop-blur-md">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs font-semibold tracking-wide text-white/65">
          {job.job_no}
        </p>
        <PriorityBadge priority={job.priority} />
      </div>

      <p className="mt-1.5 flex items-center gap-2 text-lg font-bold leading-snug">
        <span className="min-w-0 truncate">
          {job.from_loc?.name ?? job.creator?.full_name ?? "ไม่ระบุต้นทาง"}
        </span>
        <ArrowRight size={18} className="shrink-0 text-white/60" />
        <span className="min-w-0 truncate">{job.to_loc?.name ?? "ไม่ระบุปลายทาง"}</span>
      </p>

      <p className="mt-2 text-sm text-white/75">
        {equipmentLabel[job.equipment] ?? job.equipment}
        {" · "}
        สั่งเวลา {formatTime(job.created_at)} น.
      </p>

      {job.assignee?.full_name && (
        <p className="mt-1 text-sm text-white/75">
          พนักงานเปล: {job.assignee.full_name}
        </p>
      )}

      <div className="mt-3 border-t border-white/15 pt-3">
        <StatusBadge status={job.status} />
      </div>
    </li>
  );
}
