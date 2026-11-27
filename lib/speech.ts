const KEY = "tr-sound-enabled";
const EVENT = "tr-sound-change";

// ===== เปิด/ปิดเสียง (จำแยกตามแต่ละเครื่อง) =====
export function getSoundEnabled(): boolean {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

export function setSoundEnabled(on: boolean) {
  try {
    localStorage.setItem(KEY, on ? "1" : "0");
  } catch {
    // เก็บค่าไม่ได้ ก็ข้ามไป
  }
  window.dispatchEvent(new Event(EVENT));
}

export function onSoundChange(cb: () => void): () => void {
  window.addEventListener(EVENT, cb);
  window.addEventListener("storage", cb);
  return () => {
    window.removeEventListener(EVENT, cb);
    window.removeEventListener("storage", cb);
  };
}

// ===== เสียงติ๊ง-ติ๊ง =====
let ctx: AudioContext | null = null;

function getCtx(): AudioContext | null {
  if (typeof window === "undefined") return null;
  if (!ctx) {
    const AC =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext })
        .webkitAudioContext;
    if (!AC) return null;
    ctx = new AC();
  }
  return ctx;
}

// ต้องเรียกตอนผู้ใช้แตะ/กดจริง เบราว์เซอร์ถึงจะยอมให้มีเสียง
export function unlockAudio() {
  try {
    const c = getCtx();
    if (c && c.state === "suspended") void c.resume();
  } catch {
    // ข้าม
  }
  try {
    if (typeof speechSynthesis !== "undefined") {
      const u = new SpeechSynthesisUtterance(" ");
      u.volume = 0;
      speechSynthesis.speak(u);
    }
  } catch {
    // ข้าม
  }
}

function chime(): Promise<void> {
  return new Promise((resolve) => {
    try {
      const c = getCtx();
      if (!c) return resolve();
      if (c.state === "suspended") void c.resume();

      const now = c.currentTime;
      [880, 1174.66].forEach((freq, i) => {
        const t = now + i * 0.18;
        const osc = c.createOscillator();
        const gain = c.createGain();
        osc.type = "sine";
        osc.frequency.value = freq;
        gain.gain.setValueAtTime(0.0001, t);
        gain.gain.exponentialRampToValueAtTime(0.25, t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
        osc.connect(gain);
        gain.connect(c.destination);
        osc.start(t);
        osc.stop(t + 0.32);
      });
      setTimeout(resolve, 650);
    } catch {
      resolve();
    }
  });
}

// ===== เสียงพูดภาษาไทย =====
// ถ้าเครื่องมีเสียงไทยหลายเสียง เลือกเสียงผู้หญิงก่อน (ตรงกับคำลงท้าย "ค่ะ")
const FEMALE_HINT = /premwadee|achara|kanya|narisa|female|หญิง/i;

function thaiVoice(): SpeechSynthesisVoice | null {
  if (typeof speechSynthesis === "undefined") return null;
  const thai = speechSynthesis
    .getVoices()
    .filter((v) => v.lang.toLowerCase().replace("_", "-").startsWith("th"));
  return thai.find((v) => FEMALE_HINT.test(v.name)) ?? thai[0] ?? null;
}

export function hasThaiVoice(): boolean {
  return thaiVoice() !== null;
}

export type VoiceStatus = "unknown" | "thai" | "none";

// unknown = เบราว์เซอร์ยังโหลดรายการเสียงไม่เสร็จ
export function getVoiceStatus(): VoiceStatus {
  if (typeof speechSynthesis === "undefined") return "none";
  if (speechSynthesis.getVoices().length === 0) return "unknown";
  return thaiVoice() ? "thai" : "none";
}

export function onVoicesChange(cb: () => void): () => void {
  if (typeof speechSynthesis === "undefined") return () => {};
  speechSynthesis.addEventListener("voiceschanged", cb);
  return () => speechSynthesis.removeEventListener("voiceschanged", cb);
}

function speak(text: string): Promise<void> {
  return new Promise((resolve) => {
    const voice = thaiVoice();
    if (!voice) return resolve(); // ไม่มีเสียงไทย ใช้แค่เสียงติ๊ง

    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      resolve();
    };
    const timer = setTimeout(finish, 15000);

    const u = new SpeechSynthesisUtterance(text);
    u.voice = voice;
    u.lang = voice.lang;
    u.rate = 0.95;
    u.volume = 1;
    u.onend = finish;
    u.onerror = finish;

    try {
      speechSynthesis.speak(u);
    } catch {
      finish();
    }
  });
}

// ===== ประกาศ (เข้าคิว เล่นทีละรายการ) =====
let chain: Promise<void> = Promise.resolve();

export function announce(text: string) {
  chain = chain
    .then(async () => {
      await chime();
      await speak(text);
    })
    .catch(() => {});
}