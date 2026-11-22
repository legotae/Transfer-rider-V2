import type { SupabaseClient } from "@supabase/supabase-js";

export type ExtraCategory = "instant" | "timed";

// ประเภทงานเสริม (ข้อมูลจากตาราง extra_task_types ที่แอดมินจัดการได้)
export type ExtraType = {
  value: string; // รหัสประเภท
  label: string;
  category: ExtraCategory;
  hnRequired: boolean;
  isActive: boolean;
  sortOrder: number;
};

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
  type: { label: string } | null;
};

export const EXTRA_SELECT =
  "id, task_no, porter_id, task_type, category, patient_ref, status, started_at, ended_at, porter:profiles!porter_id(full_name), type:extra_task_types!task_type(label)";

type TypeRow = {
  key: string;
  label: string;
  category: ExtraCategory;
  hn_required: boolean;
  is_active: boolean;
  sort_order: number;
};

// ดึงรายการประเภทงานเสริม เรียงตามลำดับที่แอดมินตั้ง
export async function fetchExtraTypes(
  supabase: SupabaseClient,
  activeOnly: boolean
): Promise<ExtraType[]> {
  let q = supabase
    .from("extra_task_types")
    .select("key, label, category, hn_required, is_active, sort_order")
    .order("sort_order", { ascending: true })
    .order("created_at", { ascending: true });

  if (activeOnly) q = q.eq("is_active", true);

  const { data, error } = await q;
  if (error) {
    console.error("fetchExtraTypes error:", error);
    return [];
  }

  return ((data ?? []) as unknown as TypeRow[]).map((r) => ({
    value: r.key,
    label: r.label,
    category: r.category,
    hnRequired: r.hn_required,
    isActive: r.is_active,
    sortOrder: r.sort_order,
  }));
}