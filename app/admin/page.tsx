import Link from "next/link";
import { Users, MapPin, Timer, ChevronRight, ChevronLeft } from "lucide-react";
import GlassHeader from "@/components/GlassHeader";
import { requireAdminPage } from "@/lib/admin-guard";

const items = [
  {
    href: "/admin/users",
    title: "จัดการผู้ใช้",
    desc: "สร้างบัญชีหน่วยงาน/พนักงานเปล ตั้งชื่อและบทบาท ปิดใช้งาน รีเซ็ตรหัสผ่าน",
    icon: Users,
  },
  {
    href: "/admin/locations",
    title: "จัดการจุดส่ง",
    desc: "เพิ่ม แก้ชื่อ หรือซ่อนจุดส่งในรายการ",
    icon: MapPin,
  },
  {
    href: "/admin/settings",
    title: "ตั้งค่าเวลา “รอเกินเวลา”",
    desc: "กำหนดเวลาที่ถือว่ารอเกินเวลา แยกตามระดับความเร่งด่วน",
    icon: Timer,
  },
];

export default async function AdminHome() {
  await requireAdminPage();

  return (
    <main>
      <GlassHeader eyebrow="Transfer Rider" title="จัดการระบบ">
        <Link
          href="/profile"
          className="glass glass-press mt-3 inline-flex items-center gap-1 rounded-full px-3 py-1.5 text-xs font-semibold text-navy-700"
        >
          <ChevronLeft size={14} />
          กลับโปรไฟล์
        </Link>
      </GlassHeader>

      <ul className="mt-4 space-y-3 px-4">
        {items.map(({ href, title, desc, icon: Icon }, i) => (
          <li key={href} className="enter" style={{ animationDelay: `${i * 70}ms` }}>
            <Link
              href={href}
              className="glass glass-press glass-sheen flex items-center gap-3 rounded-3xl p-4"
            >
              <span className="glass-navy flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl">
                <Icon size={22} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="block font-semibold">{title}</span>
                <span className="block text-xs text-navy-500">{desc}</span>
              </span>
              <ChevronRight size={18} className="shrink-0 text-navy-500" />
            </Link>
          </li>
        ))}
      </ul>
    </main>
  );
}