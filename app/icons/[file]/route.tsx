import { ImageResponse } from "next/og";

const SIZES: Record<string, number> = {
  "icon-192.png": 192,
  "icon-512.png": 512,
  "apple-icon.png": 180,
};

type Logo = { src: string; w: number; h: number };

// ดึงโลโก้ของผู้พัฒนาจากโฟลเดอร์ public/logos (ผ่านที่อยู่เว็บเดียวกัน ใช้ได้ทั้งบนเครื่องและบนเว็บจริง)
async function loadLogo(origin: string): Promise<Logo | null> {
  try {
    const res = await fetch(new URL("/logos/mine.png", origin));
    if (!res.ok) return null;

    const buf = Buffer.from(await res.arrayBuffer());
    const isPng = buf.length > 24 && buf.subarray(1, 4).toString() === "PNG";
    if (!isPng) return null;

    return {
      src: `data:image/png;base64,${buf.toString("base64")}`,
      w: buf.readUInt32BE(16),
      h: buf.readUInt32BE(20),
    };
  } catch {
    return null;
  }
}

export async function GET(
  req: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const size = SIZES[file];
  if (!size) return new Response("Not found", { status: 404 });

  const headers = { "Cache-Control": "public, max-age=3600" };
  const logo = await loadLogo(new URL(req.url).origin);

  // ===== ไอคอนจากโลโก้ของคุณ: กลางพื้นขาว เผื่อขอบสำหรับไอคอนแบบ maskable =====
  if (logo) {
    const box = size * 0.66;
    const scale = box / Math.max(logo.w, logo.h);
    const imgW = Math.max(1, Math.round(logo.w * scale));
    const imgH = Math.max(1, Math.round(logo.h * scale));

    return new ImageResponse(
      (
        <div
          style={{
            width: "100%",
            height: "100%",
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            background: "#ffffff",
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logo.src} width={imgW} height={imgH} alt="" />
        </div>
      ),
      { width: size, height: size, headers }
    );
  }

  // ===== ไม่มีไฟล์โลโก้: ใช้ไอคอนกากบาทเดิม =====
  const box = size * 0.5;
  const bar = box * 0.34;
  const radius = box * 0.08;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background:
            "linear-gradient(135deg, #4a6a94 0%, #2f4b73 45%, #0abab5 100%)",
        }}
      >
        <div
          style={{
            position: "relative",
            display: "flex",
            width: box,
            height: box,
          }}
        >
          <div
            style={{
              position: "absolute",
              left: 0,
              top: (box - bar) / 2,
              width: box,
              height: bar,
              background: "#ffffff",
              borderRadius: radius,
            }}
          />
          <div
            style={{
              position: "absolute",
              left: (box - bar) / 2,
              top: 0,
              width: bar,
              height: box,
              background: "#ffffff",
              borderRadius: radius,
            }}
          />
        </div>
      </div>
    ),
    { width: size, height: size, headers }
  );
}