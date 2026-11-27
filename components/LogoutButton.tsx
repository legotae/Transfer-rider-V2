"use client";

import { useTransition } from "react";
import { logout } from "@/app/login/actions";
import { disablePush } from "@/lib/push-client";

export default function LogoutButton() {
  const [pending, startTransition] = useTransition();

  function handle() {
    startTransition(async () => {
      // เลิกรับแจ้งเตือนของบัญชีนี้บนเครื่องนี้ก่อนออก (ไม่รอเกิน 3 วินาที กันออกจากระบบไม่ได้)
      try {
        await Promise.race([
          disablePush(true),
          new Promise<void>((resolve) => setTimeout(resolve, 3000)),
        ]);
      } catch {
        // ข้าม ไม่ให้ขวางการออกจากระบบ
      }
      await logout();
    });
  }

  return (
    <section className="enter" style={{ animationDelay: "200ms" }}>
      <div className="ios-group">
        <button
          type="button"
          onClick={handle}
          disabled={pending}
          className="ios-row justify-center font-semibold text-rose-500 disabled:opacity-60"
        >
          {pending ? "กำลังออกจากระบบ..." : "ออกจากระบบ"}
        </button>
      </div>
    </section>
  );
}