import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import GlassHeader from "@/components/GlassHeader";
import InstallGuide from "@/components/InstallGuide";

export default function InstallPage() {
  return (
    <main>
      <GlassHeader eyebrow="Transfer Rider" title="ติดตั้งแอป">
        <Link
          href="/profile"
          className="glass glass-press mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-navy-700"
        >
          <ChevronLeft size={14} />
          กลับโปรไฟล์
        </Link>
      </GlassHeader>
      <InstallGuide />
    </main>
  );
}