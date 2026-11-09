"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { House, Clock, ChartColumn, User, Plus } from "lucide-react";

const items = [
  { href: "/", label: "หน้าแรก", icon: House },
  { href: "/history", label: "ประวัติ", icon: Clock },
  { href: "/dashboard", label: "แดชบอร์ด", icon: ChartColumn },
  { href: "/profile", label: "โปรไฟล์", icon: User },
];

export default function BottomNav({ role }: { role: string | null }) {
  const pathname = usePathname();

  // ไม่แสดงในหน้า login หรือเมื่อยังไม่ล็อกอิน
  if (!role || pathname.startsWith("/login")) return null;

  // เฉพาะผู้สั่งงานและแอดมินที่สร้างใบงานได้
  const canCreate = role === "dispatcher" || role === "admin";

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="glass flex items-center gap-1 rounded-full p-1.5">
        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              aria-label={label}
              aria-current={active ? "page" : undefined}
              className={`group relative flex h-11 items-center justify-center rounded-full px-3 transition-colors duration-300 ${
                active ? "text-white" : "text-navy-500 hover:text-navy-900"
              }`}
            >
              {/* เม็ดกระจกพื้นหลัง: โผล่ขึ้นมาแบบ spring เมื่อ active */}
              <span
                aria-hidden
                className="glass-navy absolute inset-0 rounded-full"
                style={{
                  opacity: active ? 1 : 0,
                  transform: active ? "scale(1)" : "scale(0.6)",
                  transition:
                    "transform 0.55s var(--spring), opacity 0.3s ease",
                }}
              />

              <Icon
                size={22}
                strokeWidth={active ? 2.4 : 2}
                className="relative transition-transform duration-500 [transition-timing-function:var(--spring)] group-hover:scale-110 group-active:scale-90"
              />

              {/* label ขยายด้วยเทคนิค grid 0fr → 1fr (animate ความกว้างได้ลื่น ไม่ต้องรู้ขนาดล่วงหน้า) */}
              <span
                aria-hidden={!active}
                className="relative grid"
                style={{
                  gridTemplateColumns: active ? "1fr" : "0fr",
                  opacity: active ? 1 : 0,
                  transition:
                    "grid-template-columns 0.5s var(--smooth), opacity 0.3s ease",
                }}
              >
                <span className="min-w-0 overflow-hidden">
                  <span className="block whitespace-nowrap pl-2 text-[13px] font-semibold">
                    {label}
                  </span>
                </span>
              </span>
            </Link>
          );
        })}
      </div>

      {canCreate && (
        <Link
          href="/new"
          aria-label="สร้างงานเปลใหม่"
          className="glass-tiffany glass-press glass-sheen group flex h-14 w-14 shrink-0 items-center justify-center rounded-full"
        >
          <Plus
            size={28}
            strokeWidth={2.6}
            className="transition-transform duration-500 [transition-timing-function:var(--spring)] group-hover:rotate-90"
          />
        </Link>
      )}
    </nav>
  );
}