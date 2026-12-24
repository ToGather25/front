import { useEffect, useRef, useState } from "react";

/** 네이티브 select 대신, 버튼을 눌러 드롭다운을 펼치면 그 안에서 체크박스로 여러 개를
 * 고르는 커스텀 멀티셀렉트 — 선택한 이름을 버튼에 요약해서 보여주고, 바깥을 누르면 닫힌다. */
export default function MultiSelectDropdown({
  id,
  options,
  selected,
  onChange,
  placeholder = "선택 안 함",
  className = "",
}) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onDocClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [open]);

  function toggle(name) {
    onChange(selected.includes(name) ? selected.filter((v) => v !== name) : [...selected, name]);
  }

  return (
    <div ref={wrapRef} className="relative">
      <button
        id={id}
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="listbox"
        aria-expanded={open}
        className={`w-full flex items-center justify-between gap-2 text-left ${className}`}
      >
        <span className={`truncate ${selected.length ? "" : "text-grey-5"}`}>
          {selected.length ? selected.join(", ") : placeholder}
        </span>
        <svg
          className={`w-4 h-4 text-grey-5 shrink-0 transition-transform ${open ? "rotate-180" : ""}`}
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
        </svg>
      </button>
      {open && (
        <div className="absolute left-0 right-0 top-full mt-1 z-20 max-h-56 overflow-y-auto bg-white border border-grey-3 rounded-xl shadow-lg p-2">
          {options.length === 0 ? (
            <p className="px-2 py-1.5 text-body-5 text-grey-5">선택할 수 있는 항목이 없습니다.</p>
          ) : (
            options.map((o) => (
              <label
                key={o.id}
                className="flex items-center gap-2 px-2 py-1.5 rounded-lg hover:bg-grey-1 cursor-pointer select-none text-body-4 text-grey-8"
              >
                <input
                  type="checkbox"
                  checked={selected.includes(o.name)}
                  onChange={() => toggle(o.name)}
                  className="w-4 h-4 accent-primary"
                />
                {o.name}
              </label>
            ))
          )}
        </div>
      )}
    </div>
  );
}
