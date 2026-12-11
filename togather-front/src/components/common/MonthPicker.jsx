import { useState } from "react";

function Icon({ d, size = 20, strokeWidth = 1.8 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

/** 연월 선택 바텀시트 — 캘린더 형태 화면(교회행사, 마이페이지 내 일정 등)에서 공유한다. */
export function MonthPicker({ year, month, onApply, onClose }) {
  const [y, setY] = useState(year);
  const [m, setM] = useState(month);
  const today = new Date();

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-grey-12/45" />
      <div className="absolute left-0 right-0 bottom-0 max-h-[85vh] overflow-y-auto bg-white rounded-t-[var(--size-22)] pt-2.5 px-5 pb-6">
        <div className="w-10 h-1 rounded-full bg-bluegrey-3 mx-auto mb-3.5" />
        <h3 className="text-body-3 font-bold text-grey-11 mb-3">연월 선택</h3>
        <div className="flex items-center justify-center gap-6 pb-4">
          <button type="button" onClick={() => setY((v) => v - 1)} aria-label="이전 해" className="w-8 h-8 rounded-full border border-bluegrey-3 flex items-center justify-center">
            <Icon d="M15 6l-6 6 6 6" size={16} />
          </button>
          <span className="text-sub-tit-4 font-bold text-grey-11">{y}년</span>
          <button type="button" onClick={() => setY((v) => v + 1)} aria-label="다음 해" className="w-8 h-8 rounded-full border border-bluegrey-3 flex items-center justify-center">
            <Icon d="M9 6l6 6-6 6" size={16} />
          </button>
        </div>
        <div className="grid grid-cols-4 gap-2">
          {Array.from({ length: 12 }, (_, i) => i).map((i) => {
            const isCur = y === today.getFullYear() && i === today.getMonth();
            const on = i === m;
            return (
              <button
                key={i}
                type="button"
                onClick={() => setM(i)}
                className={`relative h-13 rounded-lg border text-body-4 ${
                  on ? "bg-primary border-primary text-white font-bold" : "border-bluegrey-3 text-grey-9"
                }`}
              >
                {i + 1}월
                {isCur && !on && <span className="absolute top-1.5 right-1.5 w-1.5 h-1.5 rounded-full bg-primary" />}
              </button>
            );
          })}
        </div>
        <div className="flex gap-2.5 mt-4.5">
          <button
            type="button"
            onClick={() => {
              setY(today.getFullYear());
              setM(today.getMonth());
            }}
            className="flex-1 h-11 rounded-full border border-bluegrey-3 text-body-4 text-grey-8"
          >
            오늘
          </button>
          <button
            type="button"
            onClick={() => onApply(y, m)}
            className="flex-1 h-11 rounded-full bg-primary text-white text-body-4 font-bold"
          >
            적용
          </button>
        </div>
      </div>
    </div>
  );
}
