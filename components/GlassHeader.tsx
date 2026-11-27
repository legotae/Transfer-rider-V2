export default function GlassHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="appbar appbar-sticky px-5 pb-6 pt-[max(1.5rem,env(safe-area-inset-top))]">
      <p className="text-xs font-medium text-white/80">{eyebrow}</p>
      <h1 className="mt-0.5 text-2xl font-bold leading-tight">{title}</h1>
      {children}
    </header>
  );
}