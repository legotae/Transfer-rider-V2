export type ExtraCategory = "instant" | "timed";

export const EXTRA_TYPES: {
  value: string;
  label: string;
  category: ExtraCategory;
  hnRequired: boolean;
}[] = [
  // บันทึกทันที
  { value: "make_card", label: "ทำบัตร", category: "instant", hnRequired: true },
  { value: "lab", label: "ส่ง Lab", category: "instant", hnRequired: true },
  { value: "trash", label: "เก็บขยะ", category: "instant", hnRequired: false },
  {
    value: "restroom",
    label: "ส่งผู้ป่วยเข้าห้องน้ำ",
    category: "instant",
    hnRequired: true,
  },
  // เริ่มงาน - จบงาน
  { value: "cpr", label: "CPR", category: "timed", hnRequired: true },
  { value: "ems", label: "ออกเหตุ EMS", category: "timed", hnRequired: true },
  { value: "ambu", label: "ช่วยบีบ Ambu bag", category: "timed", hnRequired: true },
];

export const extraLabel: Record<string, string> = Object.fromEntries(
  EXTRA_TYPES.map((t) => [t.value, t.label])
);

export type ExtraTask = {
  id: string;
  task_no: string;
  porter_id: string;
  task_type: string;
  category: ExtraCategory;
  patient_ref: string | null;
  status: "running" | "done";
  started_at: string;
  ended_at: string | null;
  porter: { full_name: string } | null;
};

export const EXTRA_SELECT =
  "id, task_no, porter_id, task_type, category, patient_ref, status, started_at, ended_at, porter:profiles!porter_id(full_name)";