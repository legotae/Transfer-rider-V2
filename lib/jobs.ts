export type Job = {
  id: string;
  job_no: string;
  status: string;
  priority: string;
  equipment: string;
  note: string | null;
  patient_ref: string | null;
  created_at: string;
  due_at: string | null;
  repeat_every_min: number | null;
  last_call_no: string | null;
  completed_at: string | null;
  assigned_to: string | null;
  created_by: string | null;
  from_loc: { name: string } | null;
  to_loc: { name: string } | null;
  creator: { full_name: string } | null;
  assignee: { full_name: string } | null;
};

// ข้อความที่ใช้ดึงใบงานพร้อมชื่อจุดส่ง ผู้ส่งงาน และผู้รับงาน
export const JOB_SELECT =
  "id, job_no, status, priority, equipment, note, patient_ref, created_at, due_at, repeat_every_min, last_call_no, completed_at, assigned_to, created_by, from_loc:locations!from_location_id(name), to_loc:locations!to_location_id(name), creator:profiles!created_by(full_name), assignee:profiles!assigned_to(full_name)";

export const statusLabel: Record<string, string> = {
  pending: "รอรับงาน",
  accepted: "รับงานแล้ว",
  heading: "กำลังไปรับ",
  picked_up: "รับผู้ป่วยแล้ว",
  completed: "ส่งเสร็จ",
  cancelled: "ยกเลิก",
};

// สีสถานะ (ไม่ซ้ำกับสีความเร่งด่วน: แดง เหลือง เขียว เทา)
export const statusTone: Record<string, { chip: string; dot: string }> = {
  pending: { chip: "bg-white/90 text-navy-700 ring-1 ring-navy-100", dot: "bg-navy-500" },
  accepted: { chip: "bg-sky-500 text-white", dot: "bg-sky-500" },
  heading: { chip: "bg-indigo-500 text-white", dot: "bg-indigo-500" },
  picked_up: { chip: "bg-fuchsia-500 text-white", dot: "bg-fuchsia-500" },
  completed: { chip: "bg-navy-900 text-white", dot: "bg-navy-900" },
  cancelled: { chip: "bg-slate-300 text-slate-600", dot: "bg-slate-400" },
};

// ลำดับความคืบหน้าหลังรับงาน (ใช้วาดแถบความคืบหน้า)
export const PROGRESS_STEPS = ["accepted", "heading", "picked_up", "completed"];

// สถานะที่ยังไม่จบ (แสดงในหน้าโฮม)
export const ACTIVE_STATUSES = ["pending", "accepted", "heading", "picked_up"];

// ความเร่งด่วน: ด่วนที่สุด(แดง) ด่วน(เหลือง) ปกติ(เขียว) ทั่วไป(เทาขาว)
export const priorityLabel: Record<string, string> = {
  emergency: "ด่วนที่สุด",
  urgent: "ด่วน",
  normal: "ปกติ",
  general: "ทั่วไป",
};

export const priorityStyle: Record<string, string> = {
  emergency: "bg-red-500/90 text-white",
  urgent: "bg-amber-300/95 text-amber-950",
  normal: "bg-emerald-500/90 text-white",
  general: "bg-slate-200/90 text-slate-600",
};

// ใช้เรียงลำดับ (เลขน้อยมาก่อน)
export const PRIORITY_WEIGHT: Record<string, number> = {
  emergency: 0,
  urgent: 1,
  normal: 2,
  general: 3,
};

export const equipmentLabel: Record<string, string> = {
  stretcher: "เปลนอน",
  oxygen_stretcher: "เปลนอน + ออกซิเจน",
  wheelchair: "รถนั่ง",
  oxygen_wheelchair: "รถนั่ง + ออกซิเจน",
  bed: "เตียง",
};

// ขั้นถัดไปของพนักงานเปลในแต่ละสถานะ (สีปุ่ม = สีของสถานะที่กำลังจะไปถึง)
export type NextAction = { to: string; label: string; tone: string };

export function nextAction(status: string): NextAction | null {
  switch (status) {
    case "pending":
      return { to: "accepted", label: "รับงาน", tone: "tint-sky" };
    case "accepted":
      return { to: "heading", label: "ออกเดินทางไปรับผู้ป่วย", tone: "tint-indigo" };
    case "heading":
      return { to: "picked_up", label: "รับผู้ป่วยแล้ว", tone: "tint-fuchsia" };
    case "picked_up":
      return { to: "completed", label: "ส่งผู้ป่วยเสร็จ (จบงาน)", tone: "tint-ink" };
    default:
      return null;
  }
}

// เที่ยงคืนของ "วันนี้" ตามเวลาไทย (UTC+7) ในรูปแบบ ISO
export function startOfTodayBangkok(): string {
  const offset = 7 * 60 * 60 * 1000;
  const bangkok = new Date(Date.now() + offset);
  bangkok.setUTCHours(0, 0, 0, 0);
  return new Date(bangkok.getTime() - offset).toISOString();
}

export function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString("th-TH", {
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Asia/Bangkok",
  });
}

export function isOverdue(job: Job): boolean {
  return (
    job.status === "pending" &&
    !!job.due_at &&
    new Date(job.due_at).getTime() < Date.now()
  );
}

export function computeStats(jobs: Job[]) {
  return {
    total: jobs.length,
    completed: jobs.filter((j) => j.status === "completed").length,
    unfinished: jobs.filter(
      (j) => j.status !== "completed" && j.status !== "cancelled"
    ).length,
    overdue: jobs.filter(isOverdue).length,
  };
}

// ปุ่มจัดการที่แต่ละบทบาทเห็นบนการ์ดงาน (ฐานข้อมูลตรวจสิทธิ์ซ้ำอีกชั้น)
export function manageAbilities(
  job: Job,
  role: string | null,
  userId: string | undefined
) {
  const open = job.status !== "completed" && job.status !== "cancelled";

  if (role === "admin") {
    return { edit: open, cancel: open, remove: true };
  }

  if (role === "dispatcher" && !!userId && job.created_by === userId) {
    return {
      edit: job.status === "pending",
      cancel: ["pending", "accepted", "heading"].includes(job.status),
      remove: job.status === "pending",
    };
  }

  return { edit: false, cancel: false, remove: false };
}

// ยอดทั้ง 4 ที่กดดูรายละเอียดได้
export const statMeta: Record<
  string,
  { title: string; match: (job: Job) => boolean }
> = {
  total: { title: "สั่งทั้งหมดวันนี้", match: () => true },
  completed: { title: "สำเร็จแล้ว", match: (j) => j.status === "completed" },
  unfinished: {
    title: "ยังไม่เสร็จ",
    match: (j) => j.status !== "completed" && j.status !== "cancelled",
  },
  overdue: { title: "รอเกินเวลา", match: (j) => isOverdue(j) },
};

// ข้อมูลงานค้างที่ HN ซ้ำ (ใช้แสดงในกล่องเตือนตอนส่งงาน)
export type DuplicateJob = {
  job_no: string;
  status: string;
  created_at: string;
  sender: string;
};

// สถานะที่ฟอร์มส่งงานได้รับกลับจากเซิร์ฟเวอร์
export type CreateJobState = {
  error?: string;
  hn?: string;
  duplicates?: DuplicateJob[];
};