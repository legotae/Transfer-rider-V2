"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Download, CheckCircle2 } from "lucide-react";

type InstallEvent = Event & {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: string }>;
};

type Platform = "ios" | "android" | "desktop";

const noopSubscribe = () => () => {};

function getPlatform(): Platform {
  const ua = navigator.userAgent;
  const isIOS =
    /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
  if (isIOS) return "ios";
  return /Android/.test(ua) ? "android" : "desktop";
}

function getIosSafari(): boolean {
  return !/CriOS|FxiOS|EdgiOS|OPiOS|GSA/.test(navigator.userAgent);
}

function subscribeStandalone(cb: () => void) {
  const mq = window.matchMedia("(display-mode: standalone)");
  mq.addEventListener("change", cb);
  return () => mq.removeEventListener("change", cb);
}

function getStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

export default function InstallGuide() {
  const platform = useSyncExternalStore<Platform>(
    noopSubscribe,
    getPlatform,
    () => "desktop"
  );
  const iosSafari = useSyncExternalStore(noopSubscribe, getIosSafari, () => true);
  const standaloneNow = useSyncExternalStore(
    subscribeStandalone,
    getStandalone,
    () => false
  );

  const [installed, setInstalled] = useState(false);
  const [deferred, setDeferred] = useState<InstallEvent | null>(null);
  const standalone = standaloneNow || installed;

  useEffect(() => {
    const onPrompt = (e: Event) => {
      e.preventDefault();
      setDeferred(e as InstallEvent);
    };
    const onInstalled = () => setInstalled(true);

    window.addEventListener("beforeinstallprompt", onPrompt);
    window.addEventListener("appinstalled", onInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", onPrompt);
      window.removeEventListener("appinstalled", onInstalled);
    };
  }, []);

  async function install() {
    if (!deferred) return;
    await deferred.prompt();
    setDeferred(null);
  }

  const guides: { key: Platform; title: string; steps: string[] }[] = [
    {
      key: "ios",
      title: "iPhone / iPad",
      steps: [
        "เปิดเว็บนี้ด้วย Safari เท่านั้น (เบราว์เซอร์อื่นบน iPhone ติดตั้งไม่ได้)",
        "แตะปุ่ม แชร์ (ไอคอนสี่เหลี่ยมมีลูกศรชี้ขึ้น) ที่แถบด้านล่างหรือด้านบน",
        "เลื่อนลงแล้วแตะ “เพิ่มไปยังหน้าจอโฮม” (Add to Home Screen)",
        "แตะ “เพิ่ม” แล้วเปิดแอปจากไอคอนบนหน้าจอโฮม",
        "ล็อกอินอีกครั้งในแอปที่ติดตั้ง (ข้อมูลล็อกอินแยกจาก Safari)",
      ],
    },
    {
      key: "android",
      title: "Android (Chrome)",
      steps: [
        "แตะปุ่ม “ติดตั้งแอป” ด้านบน หรือแตะเมนู ⋮ ของ Chrome แล้วเลือก “ติดตั้งแอป” / “เพิ่มลงในหน้าจอหลัก”",
        "ยืนยันการติดตั้ง แล้วเปิดจากไอคอนบนหน้าจอ",
      ],
    },
    {
      key: "desktop",
      title: "คอมพิวเตอร์ (Chrome / Edge)",
      steps: [
        "แตะปุ่ม “ติดตั้งแอป” ด้านบน หรือคลิกไอคอนติดตั้งที่ปลายแถบที่อยู่เว็บ",
        "ยืนยันการติดตั้ง แอปจะเปิดเป็นหน้าต่างของตัวเองและมีไอคอนบนเดสก์ท็อป",
      ],
    },
  ];

  // เรียงชุดของเครื่องที่ใช้อยู่ขึ้นก่อน
  const ordered = [
    ...guides.filter((g) => g.key === platform),
    ...guides.filter((g) => g.key !== platform),
  ];

  return (
    <div className="mt-4 space-y-3 px-4">
      {standalone ? (
        <div className="enter glass flex items-center gap-3 rounded-3xl p-4">
          <CheckCircle2 className="shrink-0 text-tiffany-500" />
          <p className="text-sm font-medium">
            คุณกำลังใช้งานในโหมดแอปที่ติดตั้งแล้ว
          </p>
        </div>
      ) : (
        deferred && (
          <button
            type="button"
            onClick={install}
            className="glass-tiffany glass-press glass-sheen enter flex w-full items-center justify-center gap-2 rounded-3xl py-4 text-lg font-semibold"
          >
            <Download size={20} />
            ติดตั้งแอป
          </button>
        )
      )}

      {platform === "ios" && !iosSafari && (
        <p className="glass rounded-2xl px-4 py-3 text-sm text-amber-700">
          ตอนนี้คุณไม่ได้เปิดด้วย Safari ให้เปิดที่อยู่เว็บนี้ใน Safari ก่อนติดตั้ง
        </p>
      )}

      {ordered.map((g, i) => (
        <section
          key={g.key}
          className="enter glass rounded-3xl p-4"
          style={{ animationDelay: `${i * 70}ms` }}
        >
          <h2 className="mb-2 text-sm font-semibold">
            {g.title}
            {g.key === platform ? " (เครื่องที่คุณใช้อยู่)" : ""}
          </h2>
          <ol className="list-decimal space-y-1.5 pl-5 text-sm text-navy-700">
            {g.steps.map((s) => (
              <li key={s}>{s}</li>
            ))}
          </ol>
        </section>
      ))}

      <p className="px-1 text-[11px] text-navy-500">
        การติดตั้งบนมือถือต้องใช้ผ่านที่อยู่เว็บแบบ HTTPS ตอนนี้ระบบรันอยู่บนเครื่องของคุณ
        (localhost) จึงลองติดตั้งบนคอมพิวเตอร์ได้ก่อน ส่วนมือถือจะทำได้หลังนำระบบขึ้นเว็บจริง
      </p>
    </div>
  );
}