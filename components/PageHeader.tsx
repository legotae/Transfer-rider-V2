export default function PageHeader({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children?: React.ReactNode;
}) {
  return (
    <header className="appbar appbar-pad px-5 pt-[max(1.25rem,env(safe-area-inset-top))]">
      <div className="bar-fold">
        <div>
          <p className="pb-0.5 text-xs font-medium text-white/80">{eyebrow}</p>
        </div>
      </div>

      <h1 className="bar-title truncate font-bold leading-tight">{title}</h1>

      {children && (
        <div className="bar-fold">
          <div>
            <div className="pt-3">{children}</div>
          </div>
        </div>
      )}
    </header>
  );
}