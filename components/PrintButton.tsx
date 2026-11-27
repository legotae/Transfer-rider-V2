"use client";

import { Printer } from "lucide-react";

export default function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="glass-navy glass-press glass-sheen flex items-center justify-center gap-2 rounded-2xl px-5 py-3 font-semibold"
    >
      <Printer size={18} />
      บันทึกเป็น PDF / พิมพ์
    </button>
  );
}