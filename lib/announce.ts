// คำลงท้ายของประโยคประกาศ (เปลี่ยนเป็น "ครับ" ได้ถ้าเสียงในเครื่องเป็นผู้ชาย)
const END = "ค่ะ";

const DIGITS = ["ศูนย์", "หนึ่ง", "สอง", "สาม", "สี่", "ห้า", "หก", "เจ็ด", "แปด", "เก้า"];
const LETTERS: Record<string, string> = { T: "ที", R: "อาร์" };

// TR-0017 -> "ที อาร์ ศูนย์ ศูนย์ หนึ่ง เจ็ด"
export function spokenJobNo(jobNo: string): string {
  return [...jobNo.toUpperCase()]
    .filter((ch) => ch !== "-")
    .map((ch) => (/\d/.test(ch) ? DIGITS[Number(ch)] : (LETTERS[ch] ?? ch)))
    .join(" ");
}

// คำอ่านของชื่อย่อภาษาอังกฤษ (เพิ่มได้ตามชื่อหน่วยในโรงพยาบาล)
// หมายเหตุ: ใช้ lookaround แทน \b เพราะ \b ของ JS ไม่รองรับขอบคำระหว่างตัวอักษรไทยกับอังกฤษ
const PRONUNCIATION: [RegExp, string][] = [
  [/(?<![A-Za-z])ER(?![A-Za-z])/gi, "อีอาร์"],
  [/(?<![A-Za-z])OPD(?![A-Za-z])/gi, "โอพีดี"],
  [/(?<![A-Za-z])IPD(?![A-Za-z])/gi, "ไอพีดี"],
  [/(?<![A-Za-z])ICU(?![A-Za-z])/gi, "ไอซียู"],
  [/(?<![A-Za-z])CCU(?![A-Za-z])/gi, "ซีซียู"],
  [/(?<![A-Za-z])NCD(?![A-Za-z])/gi, "เอ็นซีดี"],
  [/(?<![A-Za-z])CT(?:-|\s)?Scan(?![A-Za-z])/gi, "ซีทีสแกน"],
  [/(?<![A-Za-z])X(?:-|\s)?ray(?![A-Za-z])/gi, "เอ็กซเรย์"],
  [/(?<![A-Za-z])Wellness(?![A-Za-z])/gi, "เวลเนส"],
  [/(?<![A-Za-z])LAB(?![A-Za-z])/gi, "แล็บ"],
];

export function spokenName(name: string): string {
  let out = name;
  for (const [re, th] of PRONUNCIATION) out = out.replace(re, th);
  return out.trim();
}

export const newOrderText = (building: string) =>
  `มีออร์เดอร์ ${spokenName(building)} เข้า${END}`;

export const cancelText = (building: string, jobNo: string) =>
  `${spokenName(building)} ยกเลิกออร์เดอร์ ${spokenJobNo(jobNo)} ${END}`;

export const returnedText = (building: string, jobNo: string) =>
  `ออร์เดอร์ ${spokenJobNo(jobNo)} ของ ${spokenName(building)} กลับมารอรับงาน${END}`;