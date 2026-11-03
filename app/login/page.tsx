"use client";

import { useActionState } from "react";
import { Ambulance } from "lucide-react";
import { login } from "./actions";

export default function LoginPage() {
  const [state, formAction, pending] = useActionState(login, undefined);

  return (
    <main className="flex min-h-dvh flex-col justify-center px-6 py-10">
      <div className="enter mb-8 text-center">
        <div className="glass-tiffany glass-press mx-auto mb-4 flex h-20 w-20 items-center justify-center rounded-[1.75rem]">
          <Ambulance size={38} />
        </div>
        <h1 className="text-3xl font-bold text-navy-900">Transfer Rider</h1>
        <p className="mt-1 text-sm text-navy-500">ระบบสั่งงานพนักงานเปล</p>
      </div>

      <form
        action={formAction}
        className="enter glass space-y-4 rounded-[2rem] p-6"
        style={{ animationDelay: "120ms" }}
      >
        <div>
          <label htmlFor="email" className="mb-1.5 block text-sm font-medium">
            อีเมล
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            className="glass-input w-full rounded-2xl px-4 py-3"
          />
        </div>

        <div>
          <label htmlFor="password" className="mb-1.5 block text-sm font-medium">
            รหัสผ่าน
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            className="glass-input w-full rounded-2xl px-4 py-3"
          />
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
    </main>
  );
}