
"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

export type SearchOption = {
  value: string;
  label: string;
};

type SearchSelectProps = {
  id: string;
  name: string;
  options: SearchOption[];
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  emptyText?: string;
  required?: boolean;
  invalidMessage?: string;
};

export default function SearchSelect({
  id,
  name,
  options,
  value,
  onChange,
  placeholder = "เลือก...",
  emptyText = "ไม่พบรายการที่ตรงกับคำค้น",
  required = false,
  invalidMessage = "กรุณาเลือกรายการ",
}: SearchSelectProps) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [active, setActive] = useState(0);

  const rootRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selected = options.find((o) => o.value === value) ?? null;

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return q
      ? options.filter((o) => o.label.toLowerCase().includes(q))
      : options;
  }, [options, query]);

  // ตรวจสอบว่ามีการเลือกค่าจริงหรือไม่
  useEffect(() => {
    inputRef.current?.setCustomValidity(
      required && !value ? invalidMessage : ""
    );
  }, [required, value, invalidMessage]);

  // ปิดรายการเมื่อแตะนอกกล่อง
  useEffect(() => {
    if (!open) return;

    const onDown = (e: PointerEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) {
        setOpen(false);
        setQuery("");
      }
    };

    document.addEventListener("pointerdown", onDown);
    return () => document.removeEventListener("pointerdown", onDown);
  }, [open]);

  // เลื่อนให้รายการที่ชี้อยู่อยู่ในมุมมอง
  useEffect(() => {
    if (!open) return;

    const el = listRef.current?.children[active] as HTMLElement | undefined;
    el?.scrollIntoView({ block: "nearest" });
  }, [active, open]);

  function openList() {
    if (open) return;

    const idx = options.findIndex((o) => o.value === value);

    setActive(idx >= 0 ? idx : 0);
    setQuery("");
    setOpen(true);
  }

  function close() {
    setOpen(false);
    setQuery("");
  }

  function choose(o: SearchOption) {
    onChange(o.value);
    inputRef.current?.setCustomValidity("");
    close();
    inputRef.current?.blur();
  }

  function onKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === "ArrowDown") {
      e.preventDefault();

      if (!open) openList();
      else {
        setActive((a) =>
          Math.min(a + 1, Math.max(filtered.length - 1, 0))
        );
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActive((a) => Math.max(a - 1, 0));
    } else if (e.key === "Enter") {
      if (open) {
        e.preventDefault();
        const o = filtered[active];
        if (o) choose(o);
      }
    } else if (e.key === "Escape" || e.key === "Tab") {
      close();
    }
  }

  return (
    <div ref={rootRef} className="relative">
      {/* ส่ง ID จุดส่งเข้า Form */}
      <input type="hidden" name={name} value={value} />

      <input
        ref={inputRef}
        id={id}
        type="text"
        role="combobox"
        aria-expanded={open}
        aria-controls={listId}
        aria-autocomplete="list"
        aria-invalid={required && !value}
        autoComplete="off"
        required={required}
        value={open ? query : (selected?.label ?? "")}
        placeholder={open && selected ? selected.label : placeholder}
        onFocus={openList}
        onClick={openList}
        onChange={(e) => {
          setQuery(e.target.value);
          setActive(0);

          if (!open) setOpen(true);

          inputRef.current?.setCustomValidity(
            required && !value ? invalidMessage : ""
          );
        }}
        onKeyDown={onKeyDown}
        className="glass-input w-full rounded-2xl py-3.5 pl-4 pr-11"
      />

      <button
        type="button"
        tabIndex={-1}
        aria-label={open ? "ปิดรายการ" : "เปิดรายการ"}
        onMouseDown={(e) => e.preventDefault()}
        onClick={() => {
          if (open) {
            close();
          } else {
            inputRef.current?.focus();
            openList();
          }
        }}
        className="absolute right-1.5 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full text-navy-500"
      >
        <ChevronDown
          size={18}
          className={`transition-transform duration-300 ${
            open ? "rotate-180" : ""
          }`}
        />
      </button>

      {open && (
        <ul
          id={listId}
          ref={listRef}
          role="listbox"
          className="pop-in absolute z-40 mt-2 max-h-64 w-full overflow-y-auto rounded-2xl bg-white p-1.5 shadow-xl shadow-navy-900/15 ring-1 ring-navy-900/10"
        >
          {filtered.length === 0 ? (
            <li className="px-3 py-3 text-sm text-navy-500">
              {emptyText}
            </li>
          ) : (
            filtered.map((o, i) => (
              <li
                key={o.value}
                role="option"
                aria-selected={o.value === value}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => choose(o)}
                onMouseEnter={() => setActive(i)}
                className={`flex cursor-pointer items-center justify-between gap-2 rounded-xl px-3 py-2.5 text-sm transition-colors ${
                  i === active ? "bg-tiffany-100/80" : ""
                } ${
                  o.value === value
                    ? "font-semibold text-navy-900"
                    : "text-navy-700"
                }`}
              >
                <span className="truncate">{o.label}</span>

                {o.value === value && (
                  <Check size={16} className="shrink-0 text-tiffany-600" />
                )}
              </li>
            ))
          )}
        </ul>
      )}
    </div>
  );
}
