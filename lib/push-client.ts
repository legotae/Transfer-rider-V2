import {
  savePushSubscription,
  removePushSubscription,
  pushRegistered,
} from "@/app/push/actions";

export type PushStatus =
  | "loading"
  | "unsupported"
  | "needs-install"
  | "denied"
  | "off"
  | "on";

function isIos(): boolean {
  const ua = navigator.userAgent;
  return (
    /iPhone|iPad|iPod/.test(ua) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

function isStandalone(): boolean {
  const nav = navigator as Navigator & { standalone?: boolean };
  return (
    window.matchMedia("(display-mode: standalone)").matches ||
    nav.standalone === true
  );
}

function urlBase64ToUint8Array(base64: string) {
  const padding = "=".repeat((4 - (base64.length % 4)) % 4);
  const b64 = (base64 + padding).replace(/-/g, "+").replace(/_/g, "/");
  const raw = atob(b64);
  const out = new Uint8Array(raw.length);
  for (let i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
  return out;
}

// รอตัวทำงานเบื้องหลังพร้อม (ไม่รอเกิน 4 วินาที กันค้าง)
function swReady(timeoutMs = 4000): Promise<ServiceWorkerRegistration | null> {
  return Promise.race([
    navigator.serviceWorker.ready,
    new Promise<null>((resolve) => setTimeout(() => resolve(null), timeoutMs)),
  ]);
}

export async function getPushStatus(): Promise<PushStatus> {
  const supported =
    "serviceWorker" in navigator &&
    "PushManager" in window &&
    "Notification" in window;

  if (!supported) {
    // iPhone/iPad: ต้องติดตั้งลงหน้าจอโฮมก่อนจึงจะมีระบบแจ้งเตือน
    return isIos() && !isStandalone() ? "needs-install" : "unsupported";
  }

  if (Notification.permission === "denied") return "denied";

  try {
    const reg = await swReady();
    if (!reg) return "off";
    const sub = await reg.pushManager.getSubscription();
    if (!sub) return "off";
    return (await pushRegistered(sub.endpoint)) ? "on" : "off";
  } catch {
    return "off";
  }
}

// ต้องเรียกจากการกดปุ่มของผู้ใช้โดยตรง เบราว์เซอร์ถึงจะยอมให้ขออนุญาต
export async function enablePush(): Promise<{ ok: boolean; error?: string }> {
  const key = process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY;
  if (!key) {
    return {
      ok: false,
      error: "ยังไม่ได้ตั้งค่า NEXT_PUBLIC_VAPID_PUBLIC_KEY ใน .env.local",
    };
  }

  const permission = await Notification.requestPermission();
  if (permission !== "granted") {
    return {
      ok: false,
      error:
        permission === "denied"
          ? "ถูกปิดกั้นการแจ้งเตือน กรุณาเปิดอนุญาตของเว็บนี้ในตั้งค่าเครื่อง/เบราว์เซอร์ แล้วโหลดหน้านี้ใหม่"
          : "ยังไม่ได้อนุญาตการแจ้งเตือน",
    };
  }

  try {
    const reg = await swReady(8000);
    if (!reg) return { ok: false, error: "ระบบแจ้งเตือนยังไม่พร้อม ลองรีโหลดหน้าแล้วกดใหม่" };

    let sub = await reg.pushManager.getSubscription();
    if (!sub) {
      sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(key),
      });
    }

    const json = sub.toJSON();
    if (!json.endpoint || !json.keys?.p256dh || !json.keys?.auth) {
      return { ok: false, error: "เบราว์เซอร์ส่งข้อมูลลงทะเบียนไม่ครบ" };
    }

    const res = await savePushSubscription(
      {
        endpoint: json.endpoint,
        keys: { p256dh: json.keys.p256dh, auth: json.keys.auth },
      },
      navigator.userAgent
    );
    if (res.error) return { ok: false, error: res.error };

    return { ok: true };
  } catch (e) {
    console.error("enablePush error:", e);
    return { ok: false, error: "เปิดแจ้งเตือนไม่สำเร็จ ลองปิดแล้วเปิดใหม่อีกครั้ง" };
  }
}

// ยกเลิกการลงทะเบียนที่เซิร์ฟเวอร์ (keepBrowser = true ตอนออกจากระบบ เพื่อไม่ต้องขออนุญาตซ้ำ)
export async function disablePush(keepBrowser = false) {
  const reg = await swReady();
  if (!reg) return;

  const sub = await reg.pushManager.getSubscription();
  if (!sub) return;

  await removePushSubscription(sub.endpoint);
  if (!keepBrowser) await sub.unsubscribe();
}