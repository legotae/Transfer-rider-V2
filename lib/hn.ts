// กฎของ HN ที่เดียว ใช้ร่วมกันทั้งหน้าฟอร์ม ตัวสแกน และฝั่งเซิร์ฟเวอร์
// ถ้า HN ของโรงพยาบาลยาวขึ้นในอนาคต แก้เลขนี้ที่เดียวพอ
export const HN_MAX_LENGTH = 8;

export const HN_PATTERN = new RegExp(`^[0-9]{1,${HN_MAX_LENGTH}}$`);

export const HN_RULE_TEXT = `HN ต้องเป็นตัวเลขไม่เกิน ${HN_MAX_LENGTH} หลัก`;

// ตัดช่องว่างและตัวขึ้นบรรทัดใหม่ที่บางครั้งติดมากับบาร์โค้ด
export function cleanHn(raw: string): string {
  return raw.replace(/\s+/g, "");
}

export function isValidHn(value: string): boolean {
  return HN_PATTERN.test(value);
}