const BKK_OFFSET_MS = 7 * 60 * 60 * 1000;

// วันที่ปัจจุบันตามเวลาไทย รูปแบบ 2026-10-30
export function todayBangkok(): string {
  return new Date(Date.now() + BKK_OFFSET_MS).toISOString().slice(0, 10);
}

// ตรวจว่าเป็นวันที่รูปแบบ YYYY-MM-DD ที่มีอยู่จริง
export function isDateStr(s: string | undefined): s is string {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return false;
  const d = new Date(`${s}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === s;
}

export function addDays(dateStr: string, days: number): string {
  const d = new Date(`${dateStr}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

// เที่ยงคืนของวันที่นั้นตามเวลาไทย ในรูปแบบ ISO (ใช้กรองในฐานข้อมูล)
export function bangkokDayStartISO(dateStr: string): string {
  return new Date(`${dateStr}T00:00:00+07:00`).toISOString();
}

// วันที่ตามเวลาไทยของเวลา ISO หนึ่งๆ
export function bangkokDateOf(iso: string): string {
  return new Date(new Date(iso).getTime() + BKK_OFFSET_MS)
    .toISOString()
    .slice(0, 10);
}

export function formatDayLabel(dateStr: string): string {
  const today = todayBangkok();
  if (dateStr === today) return "วันนี้";
  if (dateStr === addDays(today, -1)) return "เมื่อวาน";
  return new Date(`${dateStr}T00:00:00+07:00`).toLocaleDateString("th-TH", {
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone: "Asia/Bangkok",
  });
}

export function formatDuration(ms: number): string {
  const mins = Math.round(ms / 60000);
  if (mins < 1) return "ไม่ถึง 1 นาที";
  if (mins < 60) return `${mins} นาที`;
  const h = Math.floor(mins / 60);
  const m = mins % 60;
  return m ? `${h} ชม. ${m} นาที` : `${h} ชม.`;
}