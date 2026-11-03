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
    <header className="enter px-4 pt-[max(1rem,env(safe-area-inset-top))]">
      <div className="glass-navy rounded-[2rem] px-5 pb-6 pt-7">
        <p className="text-sm text-navy-100">{eyebrow}</p>
        <h1 className="mt-1 text-2xl font-bold">{title}</h1>
        {children}
      </div>
    </header>
  );
}