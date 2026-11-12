import Link from "next/link";

export default function Segmented({
  items,
}: {
  items: { label: string; href: string; active: boolean }[];
}) {
  return (
    <div className="flex rounded-2xl bg-navy-900/7 p-1">
      {items.map((i) => (
        <Link
          key={i.label}
          href={i.href}
          className={`flex-1 rounded-xl py-2 text-center text-sm font-semibold transition-all duration-300 ${
            i.active ? "bg-white text-navy-900 shadow-sm" : "text-navy-500"
          }`}
        >
          {i.label}
        </Link>
      ))}
    </div>
  );
}