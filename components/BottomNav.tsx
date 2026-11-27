"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Home, Clock, BarChart3, User, Plus } from "lucide-react";

const TABS = [
  { href: "/", label: "หน้าแรก", icon: Home },
  { href: "/history", label: "ประวัติ", icon: Clock },
  { href: "/dashboard", label: "แดชบอร์ด", icon: BarChart3 },
  { href: "/profile", label: "โปรไฟล์", icon: User },
];

// หน้าย่อยที่ให้ถือว่าอยู่ในแท็บไหน
function isActive(href: string, pathname: string): boolean {
  if (href === "/") {
    return (
      pathname === "/" ||
      ["/stats", "/job", "/new", "/extra"].some((p) => pathname.startsWith(p))
    );
  }
  if (href === "/profile") {
    return ["/profile", "/admin", "/install"].some((p) => pathname.startsWith(p));
  }
  return pathname.startsWith(href);
}

export default function BottomNav({ role }: { role: string | null }) {
  const pathname = usePathname();

  if (!role || pathname.startsWith("/login") || pathname.startsWith("/board")) {
    return null;
  }

  // ปุ่มบวก: ผู้สั่งงาน/แอดมิน = สั่งงานเปล (ทิฟฟานี่) / พนักงานเปล = งานเสริม (ฟ้า iOS)
  const fab =
    role === "porter"
      ? { href: "/extra/new", label: "บันทึกงานเสริม", cls: "tint-ios-blue ios-press" }
      : role === "dispatcher" || role === "admin"
        ? { href: "/new", label: "ส่งงานเปลใหม่", cls: "glass-tiffany glass-press" }
        : null;

  return (
    <nav
      aria-label="เมนูหลัก"
      className="pointer-events-none fixed inset-x-0 bottom-0 z-50 flex justify-center px-4 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <div className="pointer-events-auto flex items-center gap-3">
        <div className="glass flex items-center gap-1 rounded-full p-1.5">
          {TABS.map((t) => {
            const active = isActive(t.href, pathname);
            return (
              <Link
                key={t.href}
                href={t.href}
                aria-label={t.label}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2 rounded-full py-2.5 text-sm font-semibold transition-all duration-500 ease-(--spring) ${
                  active
                    ? "glass-navy px-4"
                    : "px-3.5 text-navy-700 hover:bg-white/50"
                }`}
              >
                <t.icon size={20} />
                {active && <span className="whitespace-nowrap">{t.label}</span>}
              </Link>
            );
          })}
        </div>

        {fab && (
          <Link
            href={fab.href}
            aria-label={fab.label}
            className={`flex h-14 w-14 items-center justify-center rounded-full ${fab.cls}`}
          >
            <Plus size={28} strokeWidth={2.5} />
          </Link>
        )}
      </div>
    </nav>
  );
}