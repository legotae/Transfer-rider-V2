import type { Metadata, Viewport } from "next";
import { Noto_Sans_Thai } from "next/font/google";
import "./globals.css";
import "./ui-v2.css";
import BottomNav from "@/components/BottomNav";
import PwaRegister from "@/components/PwaRegister";
import JobAnnouncer from "@/components/JobAnnouncer";
import { createClient } from "@/lib/supabase/server";

const font = Noto_Sans_Thai({
  subsets: ["thai", "latin"],
  weight: ["400", "500", "600", "700"],
});

export const metadata: Metadata = {
  title: "Transfer Rider",
  description: "ระบบสั่งงานพนักงานเปล",
  manifest: "/manifest.json",
  icons: {
    icon: "/icons/icon-192.png",
    apple: "/icons/apple-icon.png",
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
      <body className={`${font.className} antialiased`}>
        <div className="app-shell mx-auto min-h-dvh max-w-2xl pb-32">{children}</div>
        <PwaRegister />
        <JobAnnouncer role={role} userId={user?.id ?? null} />
        <BottomNav role={role} />
      </body>
    </html>
  );
}