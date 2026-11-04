"use client";

import { useState, useTransition } from "react";
import { UserPlus, Dices } from "lucide-react";
import { createUser } from "../actions";
import { randomPassword } from "@/lib/random-password";

const inputClass = "glass-input w-full rounded-2xl px-4 py-3 text-sm";

export default function CreateUserForm() {
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [role, setRole] = useState("dispatcher");
  const [password, setPassword] = useState("");
  const [msg, setMsg] = useState<{ type: "ok" | "error"; text: string } | null>(null);
  const [pending, startTransition] = useTransition();

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setMsg(null);
    startTransition(async () => {
      const res = await createUser({ name, email, role, password });
      if (res.error) {
        setMsg({ type: "error", text: res.error });
      } else {
        setMsg({ type: "ok", text: res.ok ?? "สร้างบัญชีแล้ว" });
        setName("");
        setEmail("");
        setPassword("");
      }
    });
  }

  return (
    <form onSubmit={submit} className="enter glass space-y-3 rounded-3xl p-4">
      <p className="flex items-center gap-2 text-sm font-semibold">
        <UserPlus size={16} />
        สร้างบัญชีใหม่
      </p>

      <label className="block text-xs text-navy-500">
        ชื่อที่แสดง (ผู้สั่งงานให้ตั้งเป็นชื่อหน่วย เช่น ตึกหญิง)
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          maxLength={60}
          placeholder="เช่น ตึกหญิง / สมชาย ใจดี"
          className={`${inputClass} mt-1`}
        />
      </label>

      <label className="block text-xs text-navy-500">
        อีเมล (ใช้ล็อกอิน)
        <input
          type="email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          required
          autoComplete="off"
          placeholder="เช่น female-ward@transferrider.test"
          className={`${inputClass} mt-1`}
        />
      </label>

      <label className="block text-xs text-navy-500">
        บทบาท
        <select
          value={role}
          onChange={(e) => setRole(e.target.value)}
          className={`${inputClass} mt-1`}
        >
          <option value="dispatcher">ผู้สั่งงาน (หน่วยงาน / ตึก)</option>
          <option value="porter">พนักงานเปล</option>
          <option value="admin">แอดมิน</option>
        </select>
      </label>

      <div>
        <p className="text-xs text-navy-500">รหัสผ่านเริ่มต้น (อย่างน้อย 8 ตัว)</p>
        <div className="mt-1 flex gap-2">
          <input
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={8}
            autoComplete="off"
            className={`${inputClass} min-w-0 flex-1 font-mono`}
          />
          <button
            type="button"
            onClick={() => setPassword(randomPassword())}
            className="glass glass-press flex shrink-0 items-center gap-1.5 rounded-2xl px-3 text-sm font-semibold text-navy-700"
          >
            <Dices size={16} />
            สุ่ม
          </button>
        </div>
        <p className="mt-1 text-[11px] text-navy-500">
          จดหรือแจ้งรหัสนี้ให้ผู้ใช้ก่อนกดสร้าง แล้วให้ผู้ใช้เปลี่ยนเองที่หน้าโปรไฟล์
        </p>
      </div>

      {msg && (
        <p
          className={`rounded-2xl px-4 py-3 text-sm ${
            msg.type === "ok"
              ? "bg-tiffany-100/80 text-tiffany-600"
              : "bg-rose-100/80 text-rose-600"
          }`}
        >
          {msg.text}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="glass-tiffany glass-press glass-sheen w-full rounded-2xl py-3 font-semibold disabled:opacity-60"
      >
        {pending ? "กำลังสร้าง..." : "สร้างบัญชี"}
      </button>
    </form>
  );
}