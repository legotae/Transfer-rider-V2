import { ImageResponse } from "next/og";

const SIZES: Record<string, number> = {
  "icon-192.png": 192,
  "icon-512.png": 512,
  "apple-icon.png": 180,
};

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ file: string }> }
) {
  const { file } = await params;
  const size = SIZES[file];
  if (!size) return new Response("Not found", { status: 404 });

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
    {
      width: size,
      height: size,
      headers: { "Cache-Control": "public, max-age=86400" },
    }
  );
}