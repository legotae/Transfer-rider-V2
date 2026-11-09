"use client";

import { useActionState, useState } from "react";
import { Ambulance, Mail, Lock, Eye, EyeOff } from "lucide-react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);
  const [showPassword, setShowPassword] = useState(false);

  return (
    <main className="flex min-h-dvh flex-col lg:grid lg:grid-cols-2 lg:gap-6 lg:p-6">
      {/* ===== ฝั่งแบรนด์: มือถืออยู่ด้านบน / คอมอยู่ซ้าย ===== */}
      <section className="relative flex flex-1 flex-col items-center justify-center overflow-hidden bg-gradient-to-br from-navy-900 via-navy-700 to-navy-900 px-6 pb-20 pt-16 text-center text-white lg:flex-none lg:rounded-[2rem] lg:pb-16 lg:pt-16">
        {/* ก้อนแสงตกแต่ง */}
        <div
          aria-hidden
          className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-tiffany-500/30 blur-3xl"
        />
        <div
          aria-hidden
          className="pointer-events-none absolute -bottom-24 -right-16 h-80 w-80 rounded-full bg-navy-500/50 blur-3xl"
        />

        <div className="enter relative">
          <div className="glass-tiffany glass-press mx-auto mb-5 flex h-20 w-20 items-center justify-center rounded-[1.75rem] lg:h-24 lg:w-24 lg:rounded-[2rem]">
            <Ambulance size={38} className="lg:h-11 lg:w-11" />
          </div>
          <h1 className="text-3xl font-bold tracking-tight lg:text-5xl">
            Transfer Rider
          </h1>
          <p className="mt-2 text-sm text-white/70 lg:text-base">
            ระบบสั่งงานพนักงานเปล
          </p>
        </div>
      </section>

      {/* ===== ฝั่งฟอร์ม: มือถือเป็นแผงกระจกเลื่อนขึ้น / คอมเป็นการ์ดกระจกฝั่งขวา ===== */}
      <section
        className="enter glass relative -mt-8 flex flex-col justify-center rounded-t-[2rem] bg-white/85 px-6 pb-[max(2rem,env(safe-area-inset-bottom))] pt-8 lg:mt-0 lg:rounded-[2rem] lg:bg-transparent lg:p-10"
        style={{ animationDelay: "120ms" }}
      >
        <form
          action={formAction}
          className="mx-auto w-full max-w-sm space-y-4"
        >
          {/* หัวข้อแสดงเฉพาะบนคอม (บนมือถือมีอยู่ที่ส่วนหัวแล้ว) */}
          <div className="mb-2 hidden lg:block">
            <h2 className="text-2xl font-bold text-navy-900">เข้าสู่ระบบ</h2>
            <p className="mt-1 text-sm text-navy-500">
              กรอกอีเมลและรหัสผ่านเพื่อเริ่มใช้งาน
            </p>
          </div>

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
                className="absolute right-2 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-navy-500 transition-colors hover:text-navy-900"
              >
                {showPassword ? <EyeOff size={20} /> : <Eye size={20} />}
              </button>
            </div>
          </div>

          {state?.error && (
            <p className="rounded-2xl bg-rose-100/80 px-4 py-3 text-sm text-rose-600">
              {state.error}
            </p>
          )}

          <button
            type="submit"
            disabled={pending}
            className="glass-navy glass-press glass-sheen w-full rounded-2xl py-3.5 font-semibold disabled:opacity-60"
          >
            {pending ? "กำลังเข้าสู่ระบบ..." : "เข้าสู่ระบบ"}
          </button>
        </form>
      </section>
    </main>
  );
}