import { useState, useEffect } from "react";
import { Link } from "react-router";
import { useAuth } from "@/contexts/auth";
import { useFetch } from "@/hooks/useFetch";
import { getEvents } from "@/services/eventsService";
import { getMyGroups } from "@/services/myPageService";
import { buildVisibleCategories, getDepartmentStyle } from "@/config/events.config";
import { formatKoreanDate, formatTimeRange } from "@/utils/date";
import RegistrationButton from "@/components/events/RegistrationButton";
import EventSearchBar from "@/components/events/EventSearchBar";
import EmptyState from "@/components/common/EmptyState";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import ChurchNewsTabs from "@/components/common/ChurchNewsTabs";
import { MonthPicker } from "@/components/common/MonthPicker";
import { ClockIcon, LocationIcon } from "@/components/common/icons";
import { buildCalendarCells, buildRegularWorshipEvents } from "./eventCalendarUtils";
import IcoCheckCircleUncheck from "@/assets/mob-icon/check-circle-uncheck.svg";

const WEEKDAYS = ["주일", "월", "화", "수", "목", "금", "토"];

function Icon({ d, size = 20, strokeWidth = 1.8, className = "" }) {
  return (
    <svg
      className={className}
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

/** 체크서클 배지 — check-circle.svg와 같은 모양이되, 원 배경색만 카테고리별로 바꿔 넣는다. */
function CheckCircleIcon({ color, size = 16 }) {
  return (
    <svg width={size} height={size} viewBox="0 0 14 14" fill="none" aria-hidden="true">
      <circle cx="7" cy="7" r="5.83" style={{ fill: color }} />
      <path
        d="M4.375 7L6.125 8.75L9.625 5.25"
        strokeWidth="1.4"
        strokeLinecap="round"
        strokeLinejoin="round"
        stroke="white"
      />
    </svg>
  );
}

function FilterChips({ categories, enabled, onToggle }) {
  const extras = categories.slice(2);
  return (
    <div className="flex gap-1.5 overflow-x-auto">
      {categories.map((cat) => {
        const ds = getDepartmentStyle(cat, extras);
        const on = enabled.includes(cat);
        return (
          <button
            key={cat}
            type="button"
            onClick={() => onToggle(cat)}
            aria-pressed={on}
            className={`shrink-0 h-7 pl-1.5 pr-2.5 rounded-full flex items-center gap-1 text-body-5 transition-colors ${
              on ? `${ds.chipBg} text-grey-11` : "text-grey-4"
            }`}
          >
            {on ? (
              <CheckCircleIcon color={ds.vivid} />
            ) : (
              <img src={IcoCheckCircleUncheck} alt="" width={16} height={16} className="shrink-0" />
            )}
            {cat}
          </button>
        );
      })}
    </div>
  );
}

function ViewToggleButton({ view, onToggle }) {
  const isGrid = view === "grid";
  return (
    <button
      type="button"
      onClick={onToggle}
      aria-pressed={!isGrid}
      className="shrink-0 flex items-center gap-1 text-body-5 text-grey-7"
    >
      {isGrid ? "목록" : "달력"}
      <Icon
        d={
          isGrid
            ? "M4 6h16M4 12h16M4 18h16"
            : "M8 3v3M16 3v3M4 9h16M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1Z"
        }
        size={18}
      />
    </button>
  );
}

function EventCard({ event, extras }) {
  const ds = getDepartmentStyle(event.department, extras);
  return (
    <article className="border border-bluegrey-2 rounded-xl bg-white p-4 flex flex-col gap-1.5">
      <div className="flex items-center justify-between text-caption text-grey-6">
        <span className="inline-flex items-center gap-1.5">
          <span className={`w-2 h-2 rounded-full ${ds.dot}`} />
          {event.department}
        </span>
        <span>{formatKoreanDate(event.date)}</span>
      </div>
      <h3 className="text-body-3 font-bold text-grey-11">{event.title}</h3>
      <p className="flex flex-wrap gap-3 text-caption text-grey-7">
        {event.startTime && (
          <span className="inline-flex items-center gap-1">
            <ClockIcon size={14} />
            {formatTimeRange(event.startTime, event.endTime)}
          </span>
        )}
        {event.location && (
          <span className="inline-flex items-center gap-1">
            <LocationIcon size={14} />
            {event.location}
          </span>
        )}
      </p>
      {event.canRegister && typeof event.capacity === "number" && (
        <p className="text-caption text-grey-6">
          신청 {event.registeredCount ?? 0} / {event.capacity}명
        </p>
      )}
      {!event.synthetic && (
        <div className="flex gap-2 mt-1.5">
          <Link
            to={`/교회행사/${event.id}`}
            className="flex-1 h-10 rounded-full border border-bluegrey-3 text-body-5 text-grey-8 flex items-center justify-center"
          >
            상세보기
          </Link>
          <RegistrationButton event={event} size="sm" />
        </div>
      )}
    </article>
  );
}

export default function MobileEvents({ church }) {
  const { currentUser } = useAuth();
  const today = new Date();
  const [view, setView] = useState("grid");
  const [currentDate, setCurrentDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(() => {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  });
  const [enabledCategories, setEnabledCategories] = useState([]);
  const [showPicker, setShowPicker] = useState(false);
  const [dayDetailDate, setDayDetailDate] = useState(null);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();

  const { data: events = [] } = useFetch(
    () => getEvents(church.id, { year, month: month + 1 }),
    [church.id, year, month],
    [],
  );
  const { data: myGroups = [] } = useFetch(
    () => (currentUser ? getMyGroups() : Promise.resolve([])),
    [church.id, currentUser],
    [],
  );
  const myDepartment = myGroups.find((g) => g.type === "DEPARTMENT")?.name;
  const myRegion = myGroups.find((g) => g.type === "REGION")?.name;
  const categories = buildVisibleCategories({ department: myDepartment, region: myRegion });
  // 예배/교회 행사 고정 분류 2개를 뺀 나머지(내 부서/구역) — getDepartmentStyle에 넘겨
  // DEFAULT_DEPARTMENT_STYLE(회색) 대신 COMMUNITY_PALETTE 색을 순서대로 배정받게 한다.
  const extraCategories = categories.slice(2);
  // 로그인 상태(내 부서/구역 칩 등장 여부)가 바뀌면 전부 켠 상태로 다시 맞춘다 — 로그인
  // 전엔 예배/교회 행사만 있던 칩에 내 부서/구역이 추가돼도 기본으로 켜져 있어야 하므로.
  useEffect(() => {
    setEnabledCategories(categories);
    // oxlint-disable-next-line react-hooks/exhaustive-deps
  }, [categories.join(",")]);
  const allEvents = [
    ...events,
    ...buildRegularWorshipEvents(year, month, church.worshipSchedule),
  ].filter((e) => categories.includes(e.department));

  const toggleCategory = (cat) =>
    setEnabledCategories((prev) =>
      prev.includes(cat) ? prev.filter((c) => c !== cat) : [...prev, cat],
    );

  const matchesFilter = (e) => enabledCategories.includes(e.department);
  const eventsForDate = (dateStr) =>
    allEvents.filter((e) => e.date === dateStr && matchesFilter(e));

  function changeMonth(delta) {
    const d = new Date(year, month + delta, 1);
    setCurrentDate(d);
    setSelectedDate(null);
  }

  const cells = buildCalendarCells(year, month);

  // 목록 뷰 — 이번 달 중 일정이 있는 날짜만, 날짜순으로 묶어 보여준다.
  const daysInMonth = new Date(year, month + 1, 0).getDate();
  const groupedByDay = Array.from({ length: daysInMonth }, (_, i) => i + 1)
    .map((d) => {
      const dateStr = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      return { dateStr, events: eventsForDate(dateStr) };
    })
    .filter((g) => g.events.length > 0);

  return (
    <div className="w-full">
      <ChurchNewsTabs active="교회일정" />
      <div className="flex items-center justify-between px-5 pt-4.5 pb-2">
        <button
          type="button"
          onClick={() => setShowPicker(true)}
          className="flex items-center gap-1.5 text-sub-tit-3 font-bold text-grey-11"
        >
          {year}년 {month + 1}월
          <Icon d="M6 9l6 6 6-6" size={20} strokeWidth={2} />
        </button>
        <div className="flex gap-2">
          <button
            type="button"
            onClick={() => changeMonth(-1)}
            aria-label="이전 달"
            className="w-[var(--size-30)] h-[var(--size-30)] rounded-full border border-bluegrey-3 flex items-center justify-center"
          >
            <Icon d="M15 6l-6 6 6 6" size={16} />
          </button>
          <button
            type="button"
            onClick={() => changeMonth(1)}
            aria-label="다음 달"
            className="w-[var(--size-30)] h-[var(--size-30)] rounded-full border border-bluegrey-3 flex items-center justify-center"
          >
            <Icon d="M9 6l6 6-6 6" size={16} />
          </button>
        </div>
      </div>

      <div className="px-5 pt-2 pb-5">
        <EventSearchBar />
      </div>

      <div className="flex items-center justify-between gap-2 px-5 pb-3">
        <FilterChips
          categories={categories}
          enabled={enabledCategories}
          onToggle={toggleCategory}
        />
        <ViewToggleButton
          view={view}
          onToggle={() => setView((v) => (v === "grid" ? "list" : "grid"))}
        />
      </div>

      {view === "grid" ? (
        <>
          <div className="mx-5 border border-bluegrey-2 rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 bg-bluegrey-1">
              {WEEKDAYS.map((w, i) => (
                <div
                  key={w}
                  className={`py-2 text-center text-caption font-medium ${i === 0 ? "text-red-400" : "text-grey-7"}`}
                >
                  {w}
                </div>
              ))}
            </div>
            <div className="grid grid-cols-7">
              {cells.map((cell) => {
                if (!cell.inMonth) {
                  return (
                    <div
                      key={cell.key}
                      className="min-h-17 border-t border-r border-bluegrey-1 p-1"
                    />
                  );
                }
                const dayEvents = eventsForDate(cell.dateStr);
                const isSelected = selectedDate === cell.dateStr;
                const isToday =
                  today.getFullYear() === year &&
                  today.getMonth() === month &&
                  today.getDate() === cell.day;
                return (
                  <button
                    key={cell.key}
                    type="button"
                    onClick={() => {
                      setSelectedDate(cell.dateStr);
                      setDayDetailDate(cell.dateStr);
                    }}
                    className={`min-h-17 border-t border-r border-bluegrey-1 p-1 flex flex-col items-start gap-0.5 text-left ${
                      isSelected ? "bg-bluegrey-1" : ""
                    }`}
                  >
                    <span
                      className={`w-5 h-5 flex items-center justify-center rounded-full text-caption shrink-0 ${
                        isToday ? "bg-primary text-white font-bold" : "text-grey-10"
                      }`}
                    >
                      {cell.day}
                    </span>
                    <div className="flex flex-col gap-0.5 w-full">
                      {dayEvents.slice(0, 2).map((e) => (
                        <span
                          key={e.id}
                          className={`block w-full truncate rounded-xs px-1 text-[length:var(--size-8)] leading-[var(--size-13)] ${getDepartmentStyle(e.department, extraCategories).chip}`}
                        >
                          {e.title}
                        </span>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className="text-[length:var(--size-8)] leading-[var(--size-13)] text-grey-5 px-1">
                          +{dayEvents.length - 2}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        </>
      ) : (
        <div className="px-5 flex flex-col gap-5 pb-6">
          {groupedByDay.length === 0 ? (
            <EmptyState message="조건에 맞는 일정이 없어요." />
          ) : (
            groupedByDay.map((g) => (
              <div key={g.dateStr} className="flex flex-col gap-3">
                <div className="py-2.5 rounded-lg bg-bluegrey-1 text-center text-body-5 font-semibold text-primary">
                  {formatKoreanDate(g.dateStr)} 일정
                </div>
                {g.events.map((e) => (
                  <EventCard key={e.id} event={e} extras={extraCategories} />
                ))}
              </div>
            ))
          )}
        </div>
      )}

      {dayDetailDate && (
        <div className="fixed inset-0 z-[55] bg-white flex flex-col">
          <MobilePageHeader
            title={formatKoreanDate(dayDetailDate)}
            onBack={() => setDayDetailDate(null)}
          />
          <div className="flex-1 overflow-y-auto px-5 flex flex-col gap-3 py-5">
            {eventsForDate(dayDetailDate).length > 0 ? (
              eventsForDate(dayDetailDate).map((e) => (
                <EventCard key={e.id} event={e} extras={extraCategories} />
              ))
            ) : (
              <EmptyState message="이 날은 등록된 일정이 없어요." />
            )}
          </div>
        </div>
      )}

      {showPicker && (
        <MonthPicker
          year={year}
          month={month}
          onApply={(y, m) => {
            setCurrentDate(new Date(y, m, 1));
            setSelectedDate(null);
            setShowPicker(false);
          }}
          onClose={() => setShowPicker(false)}
        />
      )}
    </div>
  );
}
