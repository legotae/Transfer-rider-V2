import Link from "next/link";
import { ChevronLeft } from "lucide-react";

export default function BackLink({
  href,
  label,
}: {
  href: string;
  label: string;
}) {
  return (
    <Link
      href={href}
      className="ios-press inline-flex items-center gap-1 rounded-full bg-white/20 px-3 py-1.5 text-xs font-semibold text-white backdrop-blur-md"
    >
      <ChevronLeft size={14} />
      {label}
    </Link>
  );
}