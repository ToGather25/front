import { useState, useEffect, useRef } from "react";
import { formatTimeKorean } from "@/utils/date";

const rowInputCls =
  "border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary";

const HOURS = Array.from({ length: 24 }, (_, i) => i);
const MINUTES = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

/** 시/분을 직접 고르는 패널 — <input type="time">은 브라우저 기본 UI라 accent-color를
 * 줘도 실제로 색이 반영되는 부분이 거의 없어서, 선택 패널을 직접 그려 primary 색을 쓴다.
 * value/onChange는 항상 "HH:MM"(24시간) 문자열이다. */
export default function TimePicker({ value, onChange, ariaLabel, widthClassName = "w-48" }) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  const [h, m] = value ? value.split(":").map(Number) : [null, null];

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  function pick(nextH, nextM) {
    const hh = String(nextH ?? h ?? 0).padStart(2, "0");
    const mm = String(nextM ?? m ?? 0).padStart(2, "0");
    onChange(`${hh}:${mm}`);
  }

  return (
    <div className="relative" ref={ref}>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-label={ariaLabel}
        aria-expanded={open}
        className={`${rowInputCls} ${widthClassName} flex items-center justify-between gap-2 ${open ? "border-primary" : ""}`}
      >
        <span className={`truncate ${value ? "text-grey-10" : "text-grey-5"}`}>
          {value ? formatTimeKorean(value) : "시간 선택"}
        </span>
        <svg className="w-4 h-4 text-grey-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="1.6" viewBox="0 0 24 24">
          <circle cx="12" cy="12" r="9" />
          <path strokeLinecap="round" d="M12 7v5l3 3" />
        </svg>
      </button>
      {open && (
        <div className="absolute z-20 mt-1 flex bg-white border border-grey-3 rounded-xl shadow-lg overflow-hidden">
          <div className="max-h-48 overflow-y-auto py-1">
            {HOURS.map((hh) => (
              <button
                key={hh}
                type="button"
                onClick={() => pick(hh, null)}
                className={`block w-16 px-3 py-1.5 text-body-5 text-center transition-colors ${
                  h === hh ? "bg-primary text-white font-semibold" : "text-grey-8 hover:bg-grey-1"
                }`}
              >
                {String(hh).padStart(2, "0")}시
              </button>
            ))}
          </div>
          <div className="max-h-48 overflow-y-auto py-1 border-l border-grey-2">
            {MINUTES.map((mm) => (
              <button
                key={mm}
                type="button"
                onClick={() => pick(null, mm)}
                className={`block w-16 px-3 py-1.5 text-body-5 text-center transition-colors ${
                  m === mm ? "bg-primary text-white font-semibold" : "text-grey-8 hover:bg-grey-1"
                }`}
              >
                {String(mm).padStart(2, "0")}분
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
