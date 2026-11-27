"use client";

import { useActionState, useState } from "react";
import { Mail, Lock, Eye, EyeOff, Check, Loader2 } from "lucide-react";
import LogoBadge from "@/components/LogoBadge";
import { login } from "./actions";

const HOSPITAL = "โรงพยาบาลสมเด็จพระยุพราชหล่มเก่า";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main
      data-bare-page
      className="flex min-h-dvh flex-col md:items-center md:justify-center md:p-8"
    >
      <div className="login-bg relative flex flex-1 flex-col overflow-hidden md:w-full md:max-w-4xl md:flex-none md:grid md:grid-cols-2 md:rounded-4xl md:shadow-2xl md:shadow-navy-900/30">
        {/* ก้อนแสงตกแต่ง */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-tiffany-500/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-navy-500/50 blur-3xl"
        />

        {/* ===== ฝั่งแบรนด์: มือถืออยู่ด้านบน / คอมและแท็บเล็ตอยู่ซ้าย ===== */}
        <section className="relative flex flex-1 flex-col items-center justify-center px-6 pb-14 pt-[max(3.5rem,env(safe-area-inset-top))] text-center text-white md:items-start md:px-12 md:py-16 md:text-left">
          <div className="login-pop flex items-center gap-3">
            <LogoBadge src="/logos/hospital.png" alt={HOSPITAL} />
            <span className="h-8 w-px bg-white/30" aria-hidden />
            <LogoBadge src="/logos/mine.png" alt="ผู้พัฒนาระบบ" />
          </div>

          <h1
            className="login-rise font-brand mt-6 text-4xl font-extrabold italic tracking-tight md:text-5xl"
            style={{ animationDelay: "120ms" }}
          >
            Transfer Rider
          </h1>

          <p
            className="login-rise mt-2 text-sm text-white/70"
            style={{ animationDelay: "200ms" }}
          >
            ระบบสั่งงานพนักงานเปล
          </p>

          {/* ชื่อโรงพยาบาล: บนคอมอยู่ใต้ชื่อแอป / บนมือถืออยู่ท้ายแผ่นฟอร์ม */}
          <p
            className="login-rise mt-6 hidden max-w-xs text-base font-medium leading-relaxed text-white/90 md:block"
            style={{ animationDelay: "280ms" }}
          >
            {HOSPITAL}
          </p>
        </section>

        {/* ===== ฝั่งฟอร์ม: มือถือเป็นแผ่นกระจกเลื่อนขึ้น / คอมเป็นการ์ดขาวฝั่งขวา ===== */}
        <section className="login-sheet relative rounded-t-[2.25rem] bg-white/90 px-6 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-7 backdrop-blur-xl md:m-8 md:flex md:flex-col md:justify-center md:rounded-[1.75rem] md:bg-white md:p-8 md:shadow-xl md:backdrop-blur-none">
          <form action={formAction} className="mx-auto w-full max-w-sm space-y-4">
            <h2 className="hidden text-2xl font-bold text-navy-900 md:block">
              เข้าสู่ระบบ
            </h2>

            <div>
              <label htmlFor="email" className="sr-only">
                อีเมล
              </label>
              <div className="relative">
                <Mail
                  size={20}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy-500"
                />
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  placeholder="อีเมล"
                  required
                  className="glass-input w-full rounded-2xl py-3.5 pl-12 pr-4"
                />
              </div>
            </div>

            <div>
              <label htmlFor="password" className="sr-only">
                รหัสผ่าน
              </label>
              <div className="relative">
                <Lock
                  size={20}
                  aria-hidden
                  className="pointer-events-none absolute left-4 top-1/2 -translate-y-1/2 text-navy-500"
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="current-password"
                  placeholder="รหัสผ่าน"
                  required
                  className="glass-input w-full rounded-2xl py-3.5 pl-12 pr-12"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? "ซ่อนรหัสผ่าน" : "แสดงรหัสผ่าน"}
                  className="ios-press absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-navy-500 hover:text-navy-900"
                >
                  <span key={String(showPassword)} className="icon-pop">
                    {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
                  </span>
                </button>
              </div>
            </div>

            {/* จดจำการเข้าสู่ระบบ */}
            <label className="flex cursor-pointer items-center gap-2.5 text-sm text-navy-700">
              <input
                type="checkbox"
                name="remember"
                defaultChecked
                className="peer sr-only"
              />
              <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-navy-500/40 bg-white transition-all duration-300 peer-checked:border-tiffany-500 peer-checked:bg-tiffany-500 peer-focus-visible:ring-2 peer-focus-visible:ring-tiffany-500/50 peer-checked:[&>svg]:scale-100">
                <Check
                  size={14}
                  strokeWidth={3}
                  className="scale-0 text-white transition-transform duration-300 ease-(--spring)"
                />
              </span>
              จดจำการเข้าสู่ระบบ
            </label>

            {state?.error && (
              <p
                key={state.error}
                className="shake rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600"
              >
                {state.error}
              </p>
            )}

            <button
              type="submit"
              disabled={pending}
              className="tint-brand ios-press glass-sheen flex w-full items-center justify-center gap-2 rounded-[1.25rem] py-3.5 font-semibold disabled:opacity-70"
            >
              {pending && <Loader2 size={18} className="animate-spin" />}
              {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
            </button>
          </form>

          {/* ท้ายแผ่น (เฉพาะมือถือ) */}
          <p className="mt-6 text-center text-xs text-navy-500 md:hidden">
            {HOSPITAL}
          </p>
        </section>
      </div>
    </main>
  );
}