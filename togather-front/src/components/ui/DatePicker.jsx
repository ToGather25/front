import { useEffect, useMemo, useRef, useState } from "react";
import { DayPicker } from "react-day-picker";

const ISO_RE = /^\d{4}-\d{2}-\d{2}$/;
const WEEKDAY_LABELS = ["일", "월", "화", "수", "목", "금", "토"];

function isoToDate(iso) {
  if (!iso || !ISO_RE.test(iso)) return undefined;
  const [y, m, d] = iso.split("-").map(Number);
  return new Date(y, m - 1, d);
}

function dateToIso(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

// react-day-picker v10은 레이아웃용 기본 CSS를 전혀 포함하지 않는다(헤드리스) — 여기서
// classNames로 전부 Tailwind 테마를 입힌다. day/day_button은 getClassNamesForModifiers가
// selected/today/outside/disabled 모디파이어를 td(day)에만 자동으로 합쳐주고 button에는
// 안 붙여주므로, td에 data-selected 등(라이브러리가 이미 심어주는 data attribute)을 Tailwind
// group-data-[...]로 읽어 button 쪽 배경/글자색을 조건부로 입힌다.
const CALENDAR_CLASS_NAMES = {
  root: "p-3",
  month: "",
  // nav(화살표)는 absolute라 가장 가까운 position 조상 기준으로 배치되는데, 그게 months가
  // 아니라 이 패널의 바깥 래퍼(DatePickerPopover의 shadow-lg div)였다 — month_caption은
  // p-3 padding 안쪽 기준으로 자연스럽게 배치되는 반면 nav는 그 바깥(패딩 전) 기준이라
  // 서로 다른 높이에서 출발해 화살표와 연/월 드롭다운이 안 맞았다. months를 relative로
  // 둬서 nav와 month_caption이 같은 기준(이 달력 칸)에서 시작하게 맞춘다.
  months: "relative",
  month_caption: "flex items-center justify-center h-9 mb-1 text-body-4 font-semibold text-grey-10",
  // 생년월일처럼 수십 년 전으로 가야 하는 경우, 화살표로 한 달씩 넘기는 건 비현실적이라
  // 연/월을 바로 고르는 드롭다운도 같이 둔다(화살표는 미세 조정용으로 남겨둠). 실제
  // 클릭 대상인 <select>는 투명하게 올려 두고, 보이는 건 그 옆의 라벨+화살표 뿐이다.
  dropdowns: "flex items-center gap-1",
  dropdown_root: "relative inline-flex items-center gap-0.5 px-1.5 py-1 rounded-md hover:bg-grey-1 transition-colors",
  dropdown: "absolute inset-0 opacity-0 cursor-pointer",
  caption_label: "flex items-center gap-0.5 pointer-events-none",
  nav: "flex items-center justify-between absolute inset-x-1 top-0 h-9 pointer-events-none",
  button_previous:
    "pointer-events-auto w-8 h-8 flex items-center justify-center rounded-lg text-grey-6 hover:bg-grey-1 disabled:opacity-30 disabled:pointer-events-none transition-colors",
  button_next:
    "pointer-events-auto w-8 h-8 flex items-center justify-center rounded-lg text-grey-6 hover:bg-grey-1 disabled:opacity-30 disabled:pointer-events-none transition-colors",
  chevron: "w-4 h-4 fill-grey-6",
  month_grid: "w-full border-collapse",
  weekdays: "",
  weekday: "w-9 h-9 text-caption font-medium text-grey-5",
  weeks: "",
  week: "",
  day: "group w-9 h-9 p-0 text-center align-middle",
  day_button:
    "w-8 h-8 flex items-center justify-center rounded-full text-body-5 text-grey-9 transition-colors hover:bg-grey-1 cursor-pointer " +
    "group-data-[today=true]:font-bold group-data-[today=true]:text-primary " +
    "group-data-[outside=true]:text-grey-3 " +
    "group-data-[disabled=true]:text-grey-3 group-data-[disabled=true]:pointer-events-none group-data-[disabled=true]:hover:bg-transparent " +
    "group-data-[selected=true]:bg-primary group-data-[selected=true]:text-white group-data-[selected=true]:font-semibold group-data-[selected=true]:hover:bg-primary",
};

const CALENDAR_FORMATTERS = {
  formatCaption: (date) => `${date.getFullYear()}년 ${date.getMonth() + 1}월`,
  formatWeekdayName: (date) => WEEKDAY_LABELS[date.getDay()],
  formatMonthDropdown: (date) => `${date.getMonth() + 1}월`,
};

function formatKoreanDate(date) {
  return `${date.getFullYear()}년 ${date.getMonth() + 1}월 ${date.getDate()}일`;
}

const CALENDAR_LABELS = {
  labelPrevious: () => "이전 달",
  labelNext: () => "다음 달",
  labelMonthDropdown: () => "월 선택",
  labelYearDropdown: () => "연도 선택",
  labelWeekday: (date) => `${WEEKDAY_LABELS[date.getDay()]}요일`,
  labelDayButton: (date, modifiers) => {
    const base = formatKoreanDate(date);
    if (modifiers.today) return `오늘, ${base}`;
    if (modifiers.selected) return `${base}, 선택됨`;
    return base;
  },
};

/** 캘린더 패널만 그린다(트리거는 호출부가 직접 만듦) — 텍스트 입력 옆에 달력 아이콘
 * 버튼만 두고 싶은 곳(HistoryEditor, EventsManage의 날짜 보조 입력)에서 쓴다. 호출부가
 * 이미 만들어 둔 relative 컨테이너 안에 그대로 넣으면 그 바로 아래에 뜬다. */
export function DatePickerPopover({ selected, onSelect, align = "start", className = "" }) {
  const [startMonth, endMonth] = useMemo(() => {
    const year = new Date().getFullYear();
    return [new Date(year - 100, 0), new Date(year + 10, 11)];
  }, []);

  return (
    <div
      data-testid="date-picker-popover"
      className={`absolute z-50 mt-2 bg-white border border-grey-3 rounded-xl shadow-lg ${
        align === "end" ? "right-0" : "left-0"
      } ${className}`}
    >
      <DayPicker
        mode="single"
        captionLayout="dropdown"
        startMonth={startMonth}
        endMonth={endMonth}
        selected={isoToDate(selected)}
        defaultMonth={isoToDate(selected)}
        onSelect={(date) => date && onSelect(dateToIso(date))}
        formatters={CALENDAR_FORMATTERS}
        labels={CALENDAR_LABELS}
        classNames={CALENDAR_CLASS_NAMES}
      />
    </div>
  );
}

const TRIGGER_BASE_CLS =
  "flex items-center justify-between gap-2 text-left disabled:opacity-50 disabled:cursor-not-allowed";
const TRIGGER_DEFAULT_VISUAL_CLS =
  "w-full border border-grey-3 rounded-xl px-4 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary transition-colors";

/** 네이티브 input[type=date]을 대체하는 테마 적용 날짜 선택기. value/onChange는 항상
 * "YYYY-MM-DD" 문자열이고, onChange는 기존 (e) => e.target.value 핸들러를 그대로 쓸 수
 * 있도록 {target:{value}} 모양으로 호출한다 — 네이티브 input을 쓰던 호출부를 value/
 * onChange/className 그대로 두고 태그만 바꿔 끼우면 된다. */
export default function DatePicker({
  value,
  onChange,
  className,
  wrapperClassName = "",
  placeholder = "날짜 선택",
  id,
  name,
  required,
  disabled,
  "aria-label": ariaLabel,
  align = "start",
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e) {
      if (ref.current && !ref.current.contains(e.target)) setOpen(false);
    }
    function onEscape(e) {
      if (e.key === "Escape") setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    document.addEventListener("keydown", onEscape);
    return () => {
      document.removeEventListener("mousedown", onClickOutside);
      document.removeEventListener("keydown", onEscape);
    };
  }, [open]);

  const clearable = !required && !disabled && value;

  return (
    <div className={`relative flex items-stretch gap-1.5 ${wrapperClassName}`} ref={ref}>
      {/* type=hidden은 constraint validation에서 아예 제외되므로, required일 때 네이티브
          "값을 입력해 주세요" 제출 차단이 그대로 동작하도록 sr-only 텍스트 입력으로 거울상을
          둔다(focus 시 바로 blur해 키보드 포커스가 여기 머무르지 않게 한다). */}
      {required && (
        <input
          type="text"
          name={name}
          required
          readOnly
          tabIndex={-1}
          aria-hidden="true"
          value={value || ""}
          className="sr-only"
          onFocus={(e) => e.target.blur()}
        />
      )}
      <button
        type="button"
        id={id}
        aria-label={ariaLabel}
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((o) => !o)}
        className={`flex-1 min-w-0 ${TRIGGER_BASE_CLS} ${className || TRIGGER_DEFAULT_VISUAL_CLS}`}
      >
        <span className={value ? "" : "text-grey-5"}>
          {value ? value.replaceAll("-", ".") : placeholder}
        </span>
        <svg
          width="16"
          height="16"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
          className="shrink-0 text-grey-5"
        >
          <rect x="3" y="4" width="18" height="18" rx="2" />
          <path d="M3 9h18M8 2v4M16 2v4" />
        </svg>
      </button>
      {clearable && (
        <button
          type="button"
          aria-label={`${ariaLabel || "날짜"} 지우기`}
          onClick={() => onChange?.({ target: { value: "", name } })}
          className="shrink-0 w-9 flex items-center justify-center rounded-xl border border-grey-3 text-grey-5 hover:text-grey-8 hover:bg-grey-1 transition-colors"
        >
          <svg width="14" height="14" fill="none" stroke="currentColor" strokeWidth="2" viewBox="0 0 24 24">
            <line x1="18" y1="6" x2="6" y2="18" />
            <line x1="6" y1="6" x2="18" y2="18" />
          </svg>
        </button>
      )}
      {open && (
        <DatePickerPopover
          align={align}
          selected={value}
          onSelect={(iso) => {
            onChange?.({ target: { value: iso, name } });
            setOpen(false);
          }}
        />
      )}
    </div>
  );
}
