const OFFLINE_HTML = `<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Transfer Rider</title>
<style>
  body{font-family:system-ui,sans-serif;background:#e9eff6;color:#1f3350;display:flex;min-height:100vh;align-items:center;justify-content:center;margin:0;padding:24px;text-align:center}
  .c{background:#fff;border-radius:24px;padding:32px;max-width:360px;box-shadow:0 10px 30px rgba(31,51,80,.15)}
  h1{font-size:20px;margin:0 0 8px}
  p{margin:0 0 20px;color:#4a6a94}
  button{background:#2f4b73;color:#fff;border:0;border-radius:14px;padding:12px 24px;font-size:16px}
</style>
</head>
<body>
<div class="c">
  <h1>ไม่มีการเชื่อมต่ออินเทอร์เน็ต</h1>
  <p>ระบบต้องใช้อินเทอร์เน็ตเพื่อแสดงงานล่าสุด กรุณาตรวจสอบการเชื่อมต่อแล้วลองอีกครั้ง</p>
  <button onclick="location.reload()">ลองอีกครั้ง</button>
</div>
</body>
</html>`;

self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.mode !== "navigate") return;

  event.respondWith(
    fetch(req).catch(
      () =>
        new Response(OFFLINE_HTML, {
          status: 503,
          headers: { "Content-Type": "text/html; charset=utf-8" },
        })
    )
  );
});

// ===== รับแจ้งเตือน =====
self.addEventListener("push", (event) => {
  let data = {};
  try {
    data = event.data ? event.data.json() : {};
    } catch {
    data = { body: event.data ? event.data.text() : "" };
  }

  const title = data.title || "Transfer Rider";

  // iPhone/iPad บังคับว่าทุกครั้งที่ได้รับ ต้องแสดงแจ้งเตือนเสมอ
  event.waitUntil(
    self.registration.showNotification(title, {
      body: data.body || "",
      icon: "/icons/icon-192.png",
      badge: "/icons/icon-192.png",
      tag: data.tag || undefined,
      data: { url: data.url || "/" },
    })
  );
});

// ===== กดแจ้งเตือนแล้วเปิดแอป =====
self.addEventListener("notificationclick", (event) => {
  event.notification.close();
  const url = (event.notification.data && event.notification.data.url) || "/";

  event.waitUntil(
    self.clients
      .matchAll({ type: "window", includeUncontrolled: true })
      .then((list) => {
        for (const client of list) {
          if ("focus" in client) {
            if ("navigate" in client) {
              client.navigate(url).catch(() => {});
            }
            return client.focus();
          }
        }
        return self.clients.openWindow(url);
      })
  );
});