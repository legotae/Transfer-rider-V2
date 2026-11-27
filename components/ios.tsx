import Link from "next/link";
import { ChevronRight } from "lucide-react";

export function IosSection({
  title,
  footer,
  delay = 0,
  children,
}: {
  title?: string;
  footer?: React.ReactNode;
  delay?: number;
  children: React.ReactNode;
}) {
  return (
    <section className="enter" style={{ animationDelay: `${delay}ms` }}>
      {title && (
        <h2 className="mb-1.5 px-4 text-xs font-semibold text-navy-500">{title}</h2>
      )}
      <div className="ios-group">{children}</div>
      {footer && <p className="mt-1.5 px-4 text-xs text-navy-500">{footer}</p>}
    </section>
  );
}

// ไอคอนสี่เหลี่ยมมุมโค้งสีต่างๆ แบบหน้าตั้งค่า iPhone (tone = คลาสสีพื้น เช่น "bg-sky-500")
export function IosIcon({
  tone,
  children,
}: {
  tone: string;
  children: React.ReactNode;
}) {
  return <span className={`ios-icon ${tone}`}>{children}</span>;
}

export function IosLinkRow({
  href,
  icon,
  title,
  subtitle,
}: {
  href: string;
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
}) {
  return (
    <Link href={href} className="ios-row">
      {icon}
      <span className="min-w-0 flex-1">
        <span className="block font-medium text-navy-900">{title}</span>
        {subtitle && (
          <span className="block text-xs text-navy-500">{subtitle}</span>
        )}
      </span>
      <ChevronRight size={18} className="shrink-0 text-navy-500/60" />
    </Link>
  );
}