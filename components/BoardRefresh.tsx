"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";

// รีเฟรชข้อมูลจอประกาศเป็นระยะ (เฉพาะตอนหน้าจออยู่ในโฟกัส)
export default function BoardRefresh({ seconds = 10 }: { seconds?: number }) {
  const router = useRouter();

  useEffect(() => {
    const id = window.setInterval(() => {
      if (document.visibilityState === "visible") router.refresh();
    }, seconds * 1000);
    return () => window.clearInterval(id);
  }, [router, seconds]);

  return null;
}