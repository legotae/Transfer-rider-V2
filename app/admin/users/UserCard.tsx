"use client";

import { useState, useTransition } from "react";
import { ChevronDown, Dices } from "lucide-react";
import { updateUser, resetPassword, setUserActive } from "../actions";
import { randomPassword } from "@/lib/random-password";

type Props = {
  id: string;
  name: string;
  role: string;
  isActive: boolean;
  email: string;
  lastSignIn: string;
  isSelf: boolean;
  adminReady: boolean;
  extra?: string;
};

type Msg = { type: "ok" | "error"; text: string } | null;

const inputClass = "glass-input w-full rounded-xl px-3 py-2.5 text-sm";

export default function UserCard(p: Props) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState(p.name);
  const [role, setRole] = useState(p.role);
  const [password, setPassword] = useState("");
  const [confirmToggle, setConfirmToggle] = useState(false);
  const [msg, setMsg] = useState<Msg>(null);
  const [pending, startTransition] = useTransition();

  function run(
    fn: () => Promise<{ error?: string; ok?: string }>,
    after?: () => void
  ) {
    setMsg(null);
    startTransition(async () => {
      const res = await fn();
      if (res.error) {
        setMsg({ type: "error", text: res.error });
      } else {
        setMsg({ type: "ok", text: res.ok ?? "บันทึกแล้ว" });
        after?.();
      }
      setConfirmToggle(false);
    });
  }

  return (
    <li className={`glass rounded-3xl p-4 ${p.isActive ? "" : "opacity-70"}`}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="flex w-full items-center justify-between gap-3 text-left"
      >
        <div className="min-w-0">
          <p className="truncate font-semibold">
            {p.name || "ไม่ระบุชื่อ"}
            {p.isSelf ? " (คุณ)" : ""}
          </p>
          <p className="truncate text-xs text-navy-500">{p.email || "-"}</p>
            <p className="text-[11px] text-navy-500">เข้าล่าสุด: {p.lastSignIn}</p>
          {p.extra && (
            <p className="text-[11px] font-semibold text-navy-700">
              บทบาทเดิม: {p.extra}
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {!p.isActive && (
            <span className="rounded-full bg-slate-200/90 px-2.5 py-1 text-[11px] font-semibold text-slate-600">
              ปิดใช้งาน
            </span>
          )}
          <ChevronDown
            size={18}
            className={`text-navy-500 transition-transform duration-300 ${
              open ? "rotate-180" : ""
            }`}
          />
        </div>
      </button>

      {open && (
        <div className="mt-4 space-y-4 border-t border-white/70 pt-4">
          <div className="space-y-2">
            <label className="block text-xs text-navy-500">
              ชื่อที่แสดง
              <input
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={60}
                className={`${inputClass} mt-1`}
              />
            </label>
            <label className="block text-xs text-navy-500">
              บทบาท
              <select
                value={role}
                onChange={(e) => setRole(e.target.value)}
                disabled={p.isSelf}
                className={`${inputClass} mt-1 disabled:opacity-60`}
              >
                <option value="dispatcher">ผู้สั่งงาน (หน่วยงาน / ตึก)</option>
                <option value="porter">พนักงานเปล</option>
                <option value="admin">แอดมิน</option>
              </select>
            </label>
            {p.isSelf && (
              <p className="text-[11px] text-navy-500">
                เปลี่ยนบทบาทของตัวเองไม่ได้
              </p>
            )}
            <button
              type="button"
              disabled={pending}
              onClick={() => run(() => updateUser(p.id, name, role))}
              className="glass-navy glass-press w-full rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
            >
              บันทึกชื่อและบทบาท
            </button>
          </div>

          {p.adminReady && (
            <div>
              <p className="text-xs text-navy-500">ตั้งรหัสผ่านใหม่ (อย่างน้อย 8 ตัว)</p>
              <div className="mt-1 flex gap-2">
                <input
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  autoComplete="off"
                  className={`${inputClass} min-w-0 flex-1 font-mono`}
                />
                <button
                  type="button"
                  onClick={() => setPassword(randomPassword())}
                  className="glass glass-press flex shrink-0 items-center gap-1 rounded-xl px-3 text-sm font-semibold text-navy-700"
                >
                  <Dices size={16} />
                  สุ่ม
                </button>
              </div>
              <button
                type="button"
                disabled={pending || password.length < 8}
                onClick={() =>
                  run(() => resetPassword(p.id, password), () => setPassword(""))
                }
                className="glass glass-press mt-2 w-full rounded-xl py-2.5 text-sm font-semibold text-navy-700 disabled:opacity-50"
              >
                ตั้งรหัสผ่านใหม่
              </button>
            </div>
          )}

          {p.adminReady && !p.isSelf && (
            <div>
              {confirmToggle ? (
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => setConfirmToggle(false)}
                    className="glass glass-press rounded-xl py-2.5 text-sm font-semibold text-navy-700"
                  >
                    ไม่ทำ
                  </button>
                  <button
                    type="button"
                    disabled={pending}
                    onClick={() => run(() => setUserActive(p.id, !p.isActive))}
                    className="glass-rose glass-press rounded-xl py-2.5 text-sm font-semibold disabled:opacity-60"
                  >
                    {p.isActive ? "ยืนยันปิดใช้งาน" : "ยืนยันเปิดใช้งาน"}
                  </button>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmToggle(true)}
                  className={`glass glass-press w-full rounded-xl py-2.5 text-sm font-semibold ${
                    p.isActive ? "text-rose-600" : "text-tiffany-600"
                  }`}
                >
                  {p.isActive ? "ปิดใช้งานบัญชีนี้" : "เปิดใช้งานบัญชีนี้อีกครั้ง"}
                </button>
              )}
            </div>
          )}

          {msg && (
            <p
              className={`rounded-xl px-3 py-2 text-xs ${
                msg.type === "ok"
                  ? "bg-tiffany-100/80 text-tiffany-600"
                  : "bg-rose-100/80 text-rose-600"
              }`}
            >
              {msg.text}
            </p>
          )}
        </div>
      )}
    </li>
  );
}