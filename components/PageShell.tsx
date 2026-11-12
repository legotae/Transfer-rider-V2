import PageHeader from "@/components/PageHeader";
import ScrollShell from "@/components/ScrollShell";

// โครงหน้าแบบเดียวกับหน้าโฮม: แอปบาร์อยู่นิ่ง ย่อตัวตอนเลื่อน เนื้อหาเลื่อนแบบ iPhone
export default function PageShell({
  eyebrow,
  title,
  headerExtra,
  children,
}: {
  eyebrow: string;
  title: string;
  headerExtra?: React.ReactNode;
  children: React.ReactNode;
}) {
  return (
    <main data-scroll-page className="flex h-dvh flex-col">
      <ScrollShell
        header={
          <PageHeader eyebrow={eyebrow} title={title}>
            {headerExtra}
          </PageHeader>
        }
      >
        {children}
      </ScrollShell>
    </main>
  );
}