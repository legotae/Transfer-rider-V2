import type { Metadata, Viewport } from "next";
import "@fontsource-variable/noto-sans-thai";
import "@fontsource/exo-2/700.css";
import "@fontsource/exo-2/800.css";
import "@fontsource/exo-2/700-italic.css";
import "@fontsource/exo-2/800-italic.css";
import "./globals.css";
import "./ui-v2.css";
import BottomNav from "@/components/BottomNav";
import PwaRegister from "@/components/PwaRegister";
import ServerClock from "@/components/ServerClock";
import JobAnnouncer from "@/components/JobAnnouncer";
import RepeatCaller from "@/components/RepeatCaller";
import { createClient } from "@/lib/supabase/server";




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
      <body className="antialiased">
        <div className="app-shell mx-auto min-h-dvh max-w-2xl pb-32">{children}</div>
        <ServerClock serverTime={serverNowMs()} />
        <PwaRegister />
        <JobAnnouncer role={role} userId={user?.id ?? null} />
        {(role === "porter" || role === "admin") && <RepeatCaller />}
        <BottomNav role={role} />
      </body>
    </html>
  );
}





