const DIGITS = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];

// TR-0012 -> "ที อาร์ ศูนย์ ศูนย์ หนึ่ง สอง" (ให้เสียงอ่านเลขทีละหลัก)
export function spokenJobNo(jobNo: string): string {
  const digits = jobNo.replace(/\D/g, "");
  return `ที อาร์ ${[...digits].map((d) => DIGITS[Number(d)]).join(" ")}`;
}

// ประโยคเรียกซ้ำ (เปลี่ยนคำลงท้ายได้ที่นี่)
export function repeatCallText(jobNo: string, building: string): string {
  return `เรียกซ้ำออร์เดอร์ ${spokenJobNo(jobNo)} ${building} ค่ะ`;
}