"use client";

import { useActionState, useState } from "react";
import { KeyRound, ChevronDown } from "lucide-react";
import { changePassword } from "@/app/profile/actions";
import { IosIcon } from "@/components/ios";

const inputClass = "glass-input w-full rounded-2xl px-4 py-3 text-sm";

export default function ChangePasswordForm() {
  const [open, setOpen] = useState(false);
  const [state, formAction, pending] = useActionState(changePassword, undefined);

  return (
    <section className="enter" style={{ animationDelay: "160ms" }}>
      <h2 className="mb-1.5 px-4 text-xs font-semibold text-navy-500">
        ความปลอดภัย
      </h2>

      <div className="ios-group">
        <button
          type="button"
          onClick={() => setOpen(!open)}
          aria-expanded={open}
          className="ios-row"
        >
          <IosIcon tone="bg-navy-700">
            <KeyRound size={18} />
          </IosIcon>
          <span className="flex-1 font-medium text-navy-900">เปลี่ยนรหัสผ่าน</span>
          <ChevronDown
            size={18}
            className={`shrink-0 text-navy-500/60 transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </button>

        <div className="fold" data-open={open}>
          <div inert={!open}>
            <form action={formAction} className="space-y-3 px-4 pb-4 pt-1">
              <input
                name="password"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="รหัสผ่านใหม่ (อย่างน้อย 8 ตัว)"
                className={inputClass}
              />
              <input
                name="confirm"
                type="password"
                autoComplete="new-password"
                required
                minLength={8}
                placeholder="พิมพ์รหัสผ่านใหม่อีกครั้ง"
                className={inputClass}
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
                className="tint-ink ios-press w-full rounded-2xl py-3 text-sm font-semibold disabled:opacity-60"
              >
                {pending ? "กำลังบันทึก..." : "บันทึกรหัสผ่านใหม่"}
              </button>
            </form>
          </div>
        </div>
      </div>
    </section>
  );
}