"use client";

import { useEffect, useRef } from "react";

export default function ScrollShell({
  header,
  children,
}: {
  header: React.ReactNode;
  children: React.ReactNode;
}) {
  const shellRef = useRef<HTMLDivElement>(null);
  const scrollerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const shell = shellRef.current;
    const scroller = scrollerRef.current;
    if (!shell || !scroller) return;

    let raf = 0;

    const update = () => {
      raf = 0;
      const y = scroller.scrollTop;
      const collapsed = shell.dataset.collapsed === "1";
      // ย่อเมื่อเลื่อนลงพอสมควร และเมื่อรายการยาวพอที่จะเลื่อนได้จริง
      // (กันแอปบาร์กระพริบถ้ามีงานแค่ไม่กี่ใบ)
      const room = scroller.scrollHeight - scroller.clientHeight;

      if (!collapsed && y > 24 && room > 140) {
        shell.dataset.collapsed = "1";
      } else if (collapsed && y < 4) {
        shell.dataset.collapsed = "0";
      }
    };

    const onScroll = () => {
      if (!raf) raf = requestAnimationFrame(update);
    };

    scroller.addEventListener("scroll", onScroll, { passive: true });
    update();

    return () => {
      scroller.removeEventListener("scroll", onScroll);
      if (raf) cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={shellRef} data-collapsed="0" className="flex min-h-0 flex-1 flex-col">
      <div className="relative z-10 shrink-0">{header}</div>
      <div
        ref={scrollerRef}
        className="ios-scroll min-h-0 flex-1 pb-[calc(8rem+env(safe-area-inset-bottom))]"
      >
        {children}
      </div>
    </div>
  );
}