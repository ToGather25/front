import { useState } from "react";

/** 브라우저 기본 <details> 삼각형 대신, 문의/기도 내용 펼치기(CollapsibleContent)와 같은
 * 회전 화살표 아이콘을 쓰는 공용 아코디언 토글. */
export default function Disclosure({
  summary,
  children,
  className = "",
  buttonClassName = "",
  contentClassName = "pt-3",
  defaultOpen = false,
}) {
  const [open, setOpen] = useState(defaultOpen);
  return (
    <div className={className}>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className={`flex items-center gap-1.5 ${buttonClassName}`}
      >
        {summary}
        <svg
          className={`w-4 h-4 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && <div className={contentClassName}>{children}</div>}
    </div>
  );
}
