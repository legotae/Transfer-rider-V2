import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai, Exo_2 } from "next/font/google";
import "./globals.css";
import "./ui-v2.css";
import BottomNav from "@/components/BottomNav";
import PwaRegister from "@/components/PwaRegister";
import ServerClock from "@/components/ServerClock";
import JobAnnouncer from "@/components/JobAnnouncer";
import { createClient } from "@/lib/supabase/server";

const font = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

// ฟอนต์ชื่อแอป (เปลี่ยนเป็น Orbitron หรือ Sora ได้ที่นี่)
const brand = Exo_2({
  subsets: ["latin"],
  weight: ["700", "800"],
  style: ["normal", "italic"],
  variable: "--font-brand",
});

// เวลาของเซิร์ฟเวอร์ ณ ตอนสร้างหน้า (ส่งให้ ServerClock ปรับนาฬิกาตัวนับ)
const serverNowMs = () => Date.now();

export const metadata: Metadata = {
  title: "Transfer Rider",
  description: "ระบบสั่งงานพนักงานเปล",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png?v=2",
    apple: "/icons/apple-icon.png?v=2",
  },
  appleWebApp: {
    capable: true,
    title: "Transfer Rider",
    statusBarStyle: "default",
  },
};

export const viewport: Viewport = {
  themeColor: "#2f4b73",
  viewportFit: "cover",
};

export default async function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  let role: string | null = null;
  if (user) {
    const { data: profile } = await supabase
      .from("profiles")
      .select("role")
      .eq("id", user.id)
      .single();
    role = profile?.role ?? null;
  }

  return (
    <html lang="th">
      <body className={`${font.className} ${brand.variable} antialiased`}>
        <div className="app-shell mx-auto min-h-dvh max-w-2xl pb-32">{children}</div>
        <ServerClock serverTime={serverNowMs()} />
        <PwaRegister />
        <JobAnnouncer role={role} userId={user?.id ?? null} />
        <BottomNav role={role} />
      </body>
    </html>
  );
}