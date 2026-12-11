import { useEffect, useRef, useState } from "react";
import PopupClose from "@/assets/web-icon/popup-close.svg";
import ArrowBack from "@/assets/web-icon/mypage-arrow-back.svg";
import { useHideHeaderOnScroll } from "@/hooks/useHideHeaderOnScroll";
import {
  getDaysInMonth,
  getFirstDayOfMonth,
  getWeekdayLabel,
  parseLocalDate,
  toDateKey,
  formatDotDate,
} from "@/utils/date";

export function IconClose() {
  return <img src={PopupClose} className="w-4 h-4" alt="" />;
}

export function IconBack() {
  return <img src={ArrowBack} className="w-[var(--size-18)] h-[var(--size-18)]" alt="" />;
}

export function ReadonlyField({ label, value, note }) {
  return (
    <div>
      <label className="block text-body-5 text-grey-7 mb-1">{label}</label>
      <div className="border border-grey-3 rounded-lg px-4 py-3 text-body-4 text-grey-8 bg-bluegrey-1 cursor-not-allowed select-none">
        {value}
      </div>
      {note && <p className="text-body-5 text-grey-6 mt-1">{note}</p>}
    </div>
  );
}

// 일요일(0)부터 시작하는 달력 팝오버. 네이티브 input[type=date]의 OS별 디자인이
// 제각각이라, 날짜 필드 전용으로 직접 그린 캘린더를 아이콘 아래에 띄운다.
function CalendarPopover({ value, onSelect, onClose }) {
  const selected = parseLocalDate(value);
  const [viewDate, setViewDate] = useState(selected ?? new Date());
  const year = viewDate.getFullYear();
  const month = viewDate.getMonth();
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const todayKey = toDateKey(new Date().getFullYear(), new Date().getMonth(), new Date().getDate());

  const cells = [...Array(firstDay).fill(null), ...Array.from({ length: daysInMonth }, (_, i) => i + 1)];

  return (
    <div className="absolute right-0 top-full mt-2 z-50 w-72 bg-white border border-grey-3 rounded-xl shadow-lg p-4">
      <div className="flex items-center justify-between mb-3">
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month - 1, 1))}
          aria-label="이전 달"
          className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-6 hover:bg-grey-2 transition-colors"
        >
          ‹
        </button>
        <p className="text-body-4 font-semibold text-grey-11">
          {year}년 {month + 1}월
        </p>
        <button
          type="button"
          onClick={() => setViewDate(new Date(year, month + 1, 1))}
          aria-label="다음 달"
          className="w-7 h-7 flex items-center justify-center rounded-lg text-grey-6 hover:bg-grey-2 transition-colors"
        >
          ›
        </button>
      </div>
      <div className="grid grid-cols-7 mb-1">
        {Array.from({ length: 7 }).map((_, idx) => (
          <div key={idx} className="text-body-5 text-grey-5 text-center py-1">
            {getWeekdayLabel(idx)}
          </div>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1 place-items-center">
        {cells.map((d, idx) => {
          if (d === null) return <div key={idx} />;
          const key = toDateKey(year, month, d);
          const isSelected = key === value;
          const isToday = key === todayKey;
          return (
            <button
              key={idx}
              type="button"
              onClick={() => {
                onSelect(key);
                onClose();
              }}
              className={`w-8 h-8 rounded-full text-body-5 transition-colors ${
                isSelected
                  ? "bg-primary text-white font-semibold"
                  : isToday
                    ? "border border-primary text-primary"
                    : "text-grey-9 hover:bg-grey-2"
              }`}
            >
              {d}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function CalendarIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" xmlns="http://www.w3.org/2000/svg">
      <path
        d="M14 6.66683H2M10.6667 1.3335V4.00016M5.33333 1.3335V4.00016M5.2 14.6668H10.8C11.9201 14.6668 12.4802 14.6668 12.908 14.4488C13.2843 14.2571 13.5903 13.9511 13.782 13.5748C14 13.147 14 12.5869 14 11.4668V5.86683C14 4.74672 14 4.18667 13.782 3.75885C13.5903 3.38252 13.2843 3.07656 12.908 2.88482C12.4802 2.66683 11.9201 2.66683 10.8 2.66683H5.2C4.0799 2.66683 3.51984 2.66683 3.09202 2.88482C2.71569 3.07656 2.40973 3.38252 2.21799 3.75885C2 4.18667 2 4.74672 2 5.86683V11.4668C2 12.5869 2 13.147 2.21799 13.5748C2.40973 13.9511 2.71569 14.2571 3.09202 14.4488C3.51984 14.6668 4.0799 14.6668 5.2 14.6668Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ClockIcon({ className = "w-4 h-4" }) {
  return (
    <svg className={className} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
      <circle cx="12" cy="12" r="9" />
      <path strokeLinecap="round" strokeLinejoin="round" d="M12 7v5l3 3" />
    </svg>
  );
}

const TIME_HOURS = Array.from({ length: 24 }, (_, i) => String(i).padStart(2, "0"));
const TIME_MINUTES = Array.from({ length: 12 }, (_, i) => String(i * 5).padStart(2, "0"));

function TimePopover({ value, onSelect }) {
  const [h, m] = (value || "").split(":");
  const hour = h || "00";
  const minute = m || "00";

  return (
    <div className="absolute right-0 top-full mt-2 z-50 w-32 bg-white border border-grey-3 rounded-xl shadow-lg p-2 flex gap-1">
      <div className="flex-1 max-h-48 overflow-y-auto">
        {TIME_HOURS.map((hh) => (
          <button
            key={hh}
            type="button"
            onClick={() => onSelect(`${hh}:${minute}`)}
            className={`w-full text-center py-1.5 rounded-lg text-body-5 transition-colors ${
              hh === hour ? "bg-primary text-white font-semibold" : "text-grey-9 hover:bg-grey-2"
            }`}
          >
            {hh}
          </button>
        ))}
      </div>
      <div className="flex-1 max-h-48 overflow-y-auto">
        {TIME_MINUTES.map((mm) => (
          <button
            key={mm}
            type="button"
            onClick={() => onSelect(`${hour}:${mm}`)}
            className={`w-full text-center py-1.5 rounded-lg text-body-5 transition-colors ${
              mm === minute ? "bg-primary text-white font-semibold" : "text-grey-9 hover:bg-grey-2"
            }`}
          >
            {mm}
          </button>
        ))}
      </div>
    </div>
  );
}

export function InputField({ label, value, onChange, placeholder, type = "text", note }) {
  const isDateTime = type === "datetime-local";
  const isDate = type === "date" || isDateTime;
  const isTimeOnly = type === "time";
  const [calendarOpen, setCalendarOpen] = useState(false);
  const [timeOpen, setTimeOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!(isDate || isTimeOnly) || (!calendarOpen && !timeOpen)) return;
    function onDocClick(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) {
        setCalendarOpen(false);
        setTimeOpen(false);
      }
    }
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [isDate, isTimeOnly, calendarOpen, timeOpen]);

  // 날짜 없이 시간만 받는 필드(일정 시작/종료 시간) — 기존 datetime-local의 시간 버튼·
  // TimePopover를 그대로 재사용한다(날짜 버튼/캘린더는 뺌).
  if (isTimeOnly) {
    return (
      <div ref={wrapRef} className="relative">
        <label className="block text-body-5 text-grey-7 mb-1">{label}</label>
        <button
          type="button"
          onClick={() => setTimeOpen((v) => !v)}
          className="w-full flex items-center justify-between border border-grey-4 rounded-lg px-3 py-3 text-body-4 bg-white outline-none focus:border-primary transition-colors"
        >
          <span className={value ? "text-grey-10" : "text-grey-5"}>{value || placeholder || "--:--"}</span>
          <ClockIcon className="w-4 h-4 text-grey-5" />
        </button>
        {timeOpen && <TimePopover value={value} onSelect={(time) => onChange({ target: { value: time } })} />}
        {note && <p className="text-body-5 text-grey-6 mt-1">{note}</p>}
      </div>
    );
  }

  if (isDate) {
    const [datePart, timePart] = (value || "").split("T");

    return (
      <div ref={wrapRef} className="relative">
        <label className="block text-body-5 text-grey-7 mb-1">{label}</label>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => {
              setCalendarOpen((v) => !v);
              setTimeOpen(false);
            }}
            className="flex-1 flex items-center justify-between border border-grey-4 rounded-lg px-3 py-3 text-body-4 bg-white outline-none focus:border-primary transition-colors"
          >
            <span className={datePart ? "text-grey-10" : "text-grey-5"}>
              {datePart ? formatDotDate(datePart) : placeholder || "연도. 월. 일."}
            </span>
            <CalendarIcon className="w-4 h-4 text-grey-5" />
          </button>
          {isDateTime && (
            <div className="relative flex-1">
              <button
                type="button"
                onClick={() => {
                  setTimeOpen((v) => !v);
                  setCalendarOpen(false);
                }}
                className="w-full flex items-center justify-between border border-grey-4 rounded-lg px-3 py-3 text-body-4 bg-white outline-none focus:border-primary transition-colors"
              >
                <span className={timePart ? "text-grey-10" : "text-grey-5"}>{timePart || "--:--"}</span>
                <ClockIcon className="w-4 h-4 text-grey-5" />
              </button>
              {timeOpen && (
                <TimePopover
                  value={timePart}
                  onSelect={(time) => onChange({ target: { value: `${datePart || ""}T${time}` } })}
                />
              )}
            </div>
          )}
        </div>
        {calendarOpen && (
          <CalendarPopover
            value={datePart}
            onSelect={(key) =>
              onChange({ target: { value: isDateTime ? `${key}T${timePart || ""}` : key } })
            }
            onClose={() => setCalendarOpen(false)}
          />
        )}
        {note && <p className="text-body-5 text-grey-6 mt-1">{note}</p>}
      </div>
    );
  }

  return (
    <div>
      <label className="block text-body-5 text-grey-7 mb-1">{label}</label>
      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className="w-full border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors"
      />
      {note && <p className="text-body-5 text-grey-6 mt-1">{note}</p>}
    </div>
  );
}

/** 모바일 "+" 추가 플로우 전용 — 화면 중앙 팝업 대신 하단에서 올라오는 시트.
 * 데스크톱은 그대로 ModalOverlay(중앙 팝업)를 쓴다. z-[60]은 하단 탭바(z-50)보다 위에
 * 있어야 하는 다른 전체화면 시트들(WeeksSheet, MonthPicker 등)과 맞춘 값 — z-50을 쓰면
 * DOM 순서상 탭바가 시트 위에 그려져 버튼을 가린다.
 * 상단 손잡이 바는 탭하면 바로 닫히고, 아래로 끌면 그만큼 따라 내려오다가 일정 거리
 * 이상 끌면 닫힌다(안드로이드/iOS 바텀시트 관례) — 손잡이만 터치 대상으로 둬서 폼
 * 입력 중 실수로 닫히지 않게 한다. */
export function MobileBottomSheet({ title, onClose, children }) {
  const DISMISS_THRESHOLD = 80;
  const [dragging, setDragging] = useState(false);
  const [dragY, setDragY] = useState(0);
  const startYRef = useRef(0);

  function handleHandlePointerDown(e) {
    e.currentTarget.setPointerCapture(e.pointerId);
    setDragging(true);
    startYRef.current = e.clientY;
  }

  function handleHandlePointerMove(e) {
    if (!dragging) return;
    setDragY(Math.max(0, e.clientY - startYRef.current));
  }

  function handleHandlePointerUp() {
    if (!dragging) return;
    setDragging(false);
    if (dragY > DISMISS_THRESHOLD) onClose();
    setDragY(0);
  }

  return (
    <div className="fixed inset-0 z-[60]">
      <button type="button" aria-label="닫기" onClick={onClose} className="absolute inset-0 bg-grey-12/45" />
      <div
        className="absolute left-0 right-0 bottom-0 max-h-[88vh] overflow-y-auto bg-white rounded-t-[var(--size-22)] pt-1 pb-6 flex flex-col"
        style={{
          transform: dragY ? `translateY(${dragY}px)` : undefined,
          transition: dragging ? "none" : "transform 0.2s ease-out",
        }}
      >
        <button
          type="button"
          aria-label="닫기"
          onClick={onClose}
          onPointerDown={handleHandlePointerDown}
          onPointerMove={handleHandlePointerMove}
          onPointerUp={handleHandlePointerUp}
          onPointerCancel={handleHandlePointerUp}
          className="w-full flex items-center justify-center py-3 shrink-0 touch-none"
        >
          <span className="w-10 h-1 rounded-full bg-bluegrey-3" />
        </button>
        <h3 className="text-sub-tit-4 font-bold text-grey-11 px-5 mb-5 shrink-0">{title}</h3>
        <div className="px-5">{children}</div>
      </div>
    </div>
  );
}

/** z-[80]은 마이페이지에서 모달 위에 뜰 수 있는 다른 전체화면 레이어들(교회행사 스타일
 * 사이드바 drawer z-[70], MobileBottomSheet z-[60], 하단 탭바 z-50)보다 항상 위에 있어야
 * 해서 그보다 큰 값으로 맞춘 것이다. */
export function ModalOverlay({ children, onClose }) {
  return (
    <div className="fixed inset-0 z-[80] flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-white rounded-md p-8 max-w-md w-full mx-4 shadow-xl">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 text-black hover:text-grey-7 transition-colors"
          aria-label="닫기"
        >
          <IconClose />
        </button>
        {children}
      </div>
    </div>
  );
}

// 2줄(대략 60자)을 넘어가는 내용만 접어두고 펼침 화살표를 보여준다 — 실제 줄바꿈
// 여부까지 재지 않는 대략치라, 짧은 글은 화살표 자체를 안 보여준다.
const CONTENT_PREVIEW_THRESHOLD = 60;

/** 문의/기도/상담 내용 — 제목 바로 아래에 보여주되, 길면 2줄로 접어두고 화살표를
 * 눌러 펼친다("더보기" 텍스트 대신 아이콘 토글 — 눌러서 펼치면 화살표가 180도
 * 돌아 "접기" 방향을 가리킨다). 화살표는 flex로 텍스트 옆에 늘어놓지 않고 내용
 * 블록의 오른쪽 위 모서리에 고정한다 — 텍스트 쪽에 화살표 너비만큼 오른쪽
 * 여백(pr-6)을 비워둬서 겹치지 않게 한다. */
export function CollapsibleContent({ content, className = "" }) {
  const [expanded, setExpanded] = useState(false);
  if (!content) return null;
  const isLong = content.length > CONTENT_PREVIEW_THRESHOLD;
  return (
    <div className={`relative ${className}`}>
      <p className={`${isLong ? "pr-6" : ""} ${expanded ? "" : "line-clamp-2"}`}>{content}</p>
      {isLong && (
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          aria-label={expanded ? "접기" : "더보기"}
          className="absolute top-0 right-0 text-grey-5 hover:text-primary transition-colors"
        >
          <svg
            className={`w-4 h-4 transition-transform ${expanded ? "rotate-180" : ""}`}
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
          </svg>
        </button>
      )}
    </div>
  );
}

export function StatusBadge({ status }) {
  const styles = {
    "진행 중": "text-primary border border-primary",
    "답변 완료": "text-bluegrey-6 bg-bluegrey-2",
    "참석 예정": "text-green bg-green/20",
    미정: "text-blue-6 bg-blue-1",
  };
  return (
    <span
      className={`text-body-6 font-semibold rounded-full px-2.5 py-1 whitespace-nowrap ${styles[status] ?? "text-grey-7 bg-grey-2"}`}
    >
      {status}
    </span>
  );
}

export function Pagination({ total, perPage, current, onChange }) {
  const totalPages = Math.max(1, Math.ceil(total / perPage));
  const pages = Array.from({ length: totalPages }, (_, i) => i + 1);

  return (
    <div className="flex items-center justify-center gap-1 mt-5">
      <button
        onClick={() => onChange(current - 1)}
        disabled={current === 1}
        className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-6 hover:bg-grey-2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M15 18l-6-6 6-6" />
        </svg>
      </button>
      {pages.map((p) => (
        <button
          key={p}
          onClick={() => onChange(p)}
          className={`w-8 h-8 rounded-lg text-body-5 transition-colors ${
            p === current ? "bg-primary text-white font-semibold" : "text-grey-7 hover:bg-grey-2"
          }`}
        >
          {p}
        </button>
      ))}
      <button
        onClick={() => onChange(current + 1)}
        disabled={current === totalPages}
        className="w-8 h-8 flex items-center justify-center rounded-lg text-grey-6 hover:bg-grey-2 disabled:opacity-30 disabled:cursor-not-allowed transition-colors"
      >
        <svg
          width="14"
          height="14"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
        >
          <path d="M9 18l6-6-6-6" />
        </svg>
      </button>
    </div>
  );
}

/** 모바일 탭 전용 "+" 플로팅 버튼 — 하단 탭바가 보일 때는 그 위로 띄우고,
 * 스크롤로 탭바가 숨으면 화면 바닥에 더 가깝게 내려와 자리를 채운다. */
export function FabButton({ onClick, ariaLabel }) {
  const { visible: navVisible } = useHideHeaderOnScroll();

  return (
    <button
      type="button"
      onClick={onClick}
      aria-label={ariaLabel}
      className="fixed right-5 w-14 h-14 rounded-full bg-primary text-white shadow-xl flex items-center justify-center z-40 transition-[bottom] duration-150"
      style={{
        bottom: navVisible
          ? "var(--h-bottom-nav-plus-12)"
          : "calc(1.5rem + env(safe-area-inset-bottom))",
      }}
    >
      <svg
        width="26"
        height="26"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        aria-hidden="true"
      >
        <path d="M12 5v14M5 12h14" />
      </svg>
    </button>
  );
}
