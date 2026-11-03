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
  const activeIndex = items.findIndex((i) => i.href === pathname);

  return (
    <nav className="fixed inset-x-0 bottom-0 z-50 flex items-center justify-center gap-3 px-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
      <div className="glass relative grid grid-cols-4 rounded-full p-1.5">
        {/* เม็ดกระจกที่เลื่อนไปหาแท็บที่เลือก */}
        <span
          aria-hidden
          className="glass-navy absolute inset-y-1.5 left-1.5 rounded-full"
          style={{
            width: "calc((100% - 0.75rem) / 4)",
            transform: `translateX(${Math.max(activeIndex, 0) * 100}%)`,
            opacity: activeIndex === -1 ? 0 : 1,
            transition: "transform 0.6s var(--spring), opacity 0.3s ease",
          }}
        />

        {items.map(({ href, label, icon: Icon }) => {
          const active = pathname === href;
          return (
            <Link
              key={href}
              href={href}
              className={`group relative z-10 flex w-[3.75rem] flex-col items-center gap-0.5 rounded-full py-2 text-[11px] font-medium transition-colors duration-300 ${
                active ? "text-white" : "text-navy-500 hover:text-navy-900"
              }`}
            >
              <Icon
                size={22}
                strokeWidth={active ? 2.4 : 2}
                className="transition-transform duration-500 [transition-timing-function:var(--spring)] group-hover:scale-110 group-active:scale-90"
              />
              {label}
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