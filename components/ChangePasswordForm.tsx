"use client";

import { useActionState } from "react";
import { KeyRound } from "lucide-react";
import { changePassword } from "@/app/profile/actions";

export default function ChangePasswordForm() {
  const [state, formAction, pending] = useActionState(changePassword, undefined);

  return (
    <form
      action={formAction}
      className="enter glass space-y-3 rounded-3xl p-4"
      style={{ animationDelay: "140ms" }}
    >
      <p className="flex items-center gap-2 text-sm font-semibold">
        <KeyRound size={16} />
        เปลี่ยนรหัสผ่าน
      </p>

      <input
        name="password"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        placeholder="รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)"
        className="glass-input w-full rounded-2xl px-4 py-3 text-sm"
      />
      <input
        name="confirm"
        type="password"
        autoComplete="new-password"
        required
        minLength={8}
        placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง"
        className="glass-input w-full rounded-2xl px-4 py-3 text-sm"
      />

      {state?.error && (
        <p className="rounded-xl bg-rose-100/80 px-3 py-2 text-xs text-rose-600">
          {state.error}
        </p>
      )}
      {state?.ok && (
        <p className="rounded-xl bg-tiffany-100/80 px-3 py-2 text-xs text-tiffany-600">
          {state.ok}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="glass-navy glass-press w-full rounded-2xl py-3 text-sm font-semibold disabled:opacity-60"
      >
        {pending ? "กำลังบันทึก..." : "เปลี่ยนรหัสผ่าน"}
      </button>
    </form>
  );
}