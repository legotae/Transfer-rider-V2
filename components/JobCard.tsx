import JobActionButton from "@/components/JobActionButton";
import JobManageButtons from "@/components/JobManageButtons";
import JobReleaseButton from "@/components/JobReleaseButton";
import {
  type Job,
  statusLabel,
  priorityLabel,
  priorityStyle,
  equipmentLabel,
  formatTime,
  isOverdue,
  nextAction,
  manageAbilities,
} from "@/lib/jobs";

function statusChipClass(job: Job) {
  if (isOverdue(job)) return "bg-rose-500/90 text-white";
  if (job.status === "completed") return "bg-tiffany-500/90 text-white";
  if (job.status === "cancelled") return "bg-navy-100/90 text-navy-500";
  return "bg-white/70 text-tiffany-600";
}

export default function JobCard({
  job: j,
  role,
  userId,
  delay = 0,
}: {
  job: Job;
  role: string | null;
  userId: string | undefined;
  delay?: number;
}) {
  const next = nextAction(j.status);
  const mine = !!userId && j.assigned_to === userId;
  const active = j.status !== "completed" && j.status !== "cancelled";
  const canWork = role === "porter" || role === "admin";
  const showButton =
    canWork && !!next && (j.status === "pending" || mine || role === "admin");
  const manage = manageAbilities(j, role, userId);
  const showManage = manage.edit || manage.cancel || manage.remove;
  const canRelease =
    canWork &&
    (j.status === "accepted" || j.status === "heading") &&
    (mine || role === "admin");

  const ring = isOverdue(j)
    ? "ring-2 ring-rose-400/70"
    : mine && active
      ? "ring-2 ring-tiffany-400/70"
      : "";

  return (
    <li
      className={`enter glass glass-press glass-sheen rounded-3xl p-4 ${ring} ${
        j.status === "cancelled" ? "opacity-70" : ""
      }`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <div className="flex items-center justify-between gap-2">
        <span className="font-semibold">{j.job_no}</span>
        <div className="flex items-center gap-1.5">
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${
              priorityStyle[j.priority] ?? priorityStyle.general
            }`}
          >
            {priorityLabel[j.priority] ?? j.priority}
          </span>
          <span
            className={`rounded-full px-2.5 py-1 text-[11px] font-semibold ${statusChipClass(j)}`}
          >
            {isOverdue(j) ? "รอเกินเวลา" : (statusLabel[j.status] ?? j.status)}
          </span>
        </div>
      </div>

      <p className="mt-2 text-sm text-navy-700">
        {j.from_loc?.name ?? j.creator?.full_name ?? "-"} → {j.to_loc?.name ?? "-"}
      </p>

      <p className="mt-1 text-xs text-navy-500">
        {equipmentLabel[j.equipment] ?? j.equipment}
        {j.patient_ref ? ` · HN ${j.patient_ref}` : ""}
        {` · ${formatTime(j.created_at)} น.`}
      </p>

      {j.assignee?.full_name && (
        <p className="mt-1 text-xs text-navy-500">
          พนักงานเปล: {j.assignee.full_name}
          {mine ? " (คุณ)" : ""}
        </p>
      )}

      {j.note && (
        <p className="mt-2 text-xs text-navy-500">หมายเหตุ: {j.note}</p>
      )}

      {showButton && next && (
        <JobActionButton
          jobId={j.id}
          to={next.to}
          label={next.label}
          tone={next.tone}
        />
      )}

      {canRelease && <JobReleaseButton jobId={j.id} jobNo={j.job_no} />}

      {showManage && (
        <JobManageButtons
          jobId={j.id}
          jobNo={j.job_no}
          canEdit={manage.edit}
          canCancel={manage.cancel}
          canDelete={manage.remove}
        />
      )}
    </li>
  );
}