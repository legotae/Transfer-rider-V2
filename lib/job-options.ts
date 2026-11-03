export const priorityOptions = [
  {
    value: "emergency",
    label: "ด่วนที่สุด",
    idle: "bg-red-100/80 text-red-700",
    on: "peer-checked:bg-red-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-red-500/40",
  },
  {
    value: "urgent",
    label: "ด่วน",
    idle: "bg-amber-100/80 text-amber-800",
    on: "peer-checked:bg-amber-300 peer-checked:text-amber-950 peer-checked:shadow-lg peer-checked:shadow-amber-400/40",
  },
  {
    value: "normal",
    label: "ปกติ",
    idle: "bg-emerald-100/80 text-emerald-700",
    on: "peer-checked:bg-emerald-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-emerald-500/40",
  },
  {
    value: "general",
    label: "ทั่วไป",
    idle: "bg-slate-100/80 text-slate-500",
    on: "peer-checked:bg-slate-300 peer-checked:text-slate-800 peer-checked:shadow-lg peer-checked:shadow-slate-400/40",
  },
];

export const equipmentOptions = [
  {
    value: "stretcher",
    label: "เปลนอน",
    idle: "bg-white/55 text-navy-700",
    on: "peer-checked:bg-navy-700 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-navy-900/30",
  },
  {
    value: "oxygen_stretcher",
    label: "เปลนอน + ออกซิเจน",
    idle: "bg-tiffany-100/70 text-tiffany-600",
    on: "peer-checked:bg-tiffany-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-tiffany-600/40",
  },
  {
    value: "wheelchair",
    label: "รถนั่ง",
    idle: "bg-white/55 text-navy-700",
    on: "peer-checked:bg-navy-700 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-navy-900/30",
  },
  {
    value: "oxygen_wheelchair",
    label: "รถนั่ง + ออกซิเจน",
    idle: "bg-tiffany-100/70 text-tiffany-600",
    on: "peer-checked:bg-tiffany-500 peer-checked:text-white peer-checked:shadow-lg peer-checked:shadow-tiffany-600/40",
  },
];

export const PRIORITY_VALUES = priorityOptions.map((p) => p.value);
export const EQUIPMENT_VALUES = equipmentOptions.map((e) => e.value);