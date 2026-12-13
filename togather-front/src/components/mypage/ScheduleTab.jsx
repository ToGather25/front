import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { addMySchedule, updateMySchedule, deleteMySchedule } from "@/services/myPageService";
import { useToast } from "@/contexts/ToastContext";
import { parseLocalDate, formatKoreanDate, formatTimeRange } from "@/utils/date";
import { buildCalendarCells } from "@/pages/Events/eventCalendarUtils";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { MonthPicker } from "@/components/common/MonthPicker";
import { InputField, ModalOverlay, MobileBottomSheet } from "./shared";
import { ClockIcon, LocationIcon, MemoIcon } from "@/components/common/icons";

const WEEKDAYS = ["주일", "월", "화", "수", "목", "금", "토"];

const SCHEDULE_CATEGORIES = ["예배", "모임", "기도", "상담", "기타"];
const CATEGORY_CHIP_STYLE = {
  예배: "bg-blue-1 text-blue-8",
  모임: "bg-point-1 text-point-8",
  기도: "bg-[#e0f5eb] text-[#00713c]",
  상담: "bg-[#e3f2fd] text-[#1a7bc0]",
  기타: "bg-bluegrey-1 text-bluegrey-7",
};

function ddayLabel(dateStr) {
  const target = parseLocalDate(dateStr);
  if (!target) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return "D-day";
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
}

const EMPTY_SCHEDULE_FORM = {
  date: "",
  startTime: "",
  endTime: "",
  title: "",
  category: "",
  location: "",
  memo: "",
};

/** 캘린더 셀 안에 들어가는 일정 칩 — 행사 캘린더의 부서 칩과 같은 자리지만, 내 일정은
 * 분류가 없어 고정된 한 가지 색만 쓴다. onClick이 없으면(모바일 — 셀 전체가 이미 button이라
 * button을 또 넣을 수 없음) 비상호작용 span으로 렌더링한다. */
function ScheduleChip({ item, onClick, className = "" }) {
  const sharedClassName = `block w-full text-left truncate rounded bg-blue-1 text-primary ${className}`;
  if (!onClick) return <span className={sharedClassName}>{item.title}</span>;
  return (
    <button type="button" onClick={onClick} className={sharedClassName}>
      {item.title}
    </button>
  );
}

/** 선택한 날짜의 일정 한 건을 보여주는 행 — 데스크톱 사이드바와 모바일 날짜 상세
 * 화면이 공유한다. 교회행사 카드와 같은 배치(분류 칩 → 타이틀 → 시간·장소 한 줄)를 쓴다. */
function ScheduleRow({ item, onClick }) {
  const { category, location, startTime, endTime, memo } = item;
  return (
    <button
      type="button"
      onClick={onClick}
      className="w-full flex flex-col gap-1.5 bg-white rounded-xl p-4 shadow-[var(--shadow-card-xs)] text-left"
    >
      <div className="flex items-center justify-between">
        {category ? (
          <span
            className={`text-body-6 font-semibold px-2 py-0.5 rounded-full ${CATEGORY_CHIP_STYLE[category]}`}
          >
            {category}
          </span>
        ) : (
          <span />
        )}
        <span className="text-body-6 font-bold text-primary">{ddayLabel(item.date)}</span>
      </div>
      <p className="text-body-3 font-bold text-grey-11 ml-1">{item.title}</p>
      <p className="flex flex-wrap items-center gap-3 text-caption text-grey-7">
        {startTime && (
          <span className="inline-flex items-center gap-1">
            <ClockIcon size={14} />
            {formatTimeRange(startTime, endTime)}
          </span>
        )}
        {location && (
          <span className="inline-flex items-center gap-1">
            <LocationIcon size={14} />
            {location}
          </span>
        )}
        {memo && (
          <span className="inline-flex items-center gap-1 min-w-0">
            <MemoIcon size={14} className="shrink-0" />
            <span className="break-words">{memo}</span>
          </span>
        )}
      </p>
    </button>
  );
}

function ChevronIcon({ dir }) {
  const d = dir === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6";
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
    >
      <path strokeLinecap="round" strokeLinejoin="round" d={d} />
    </svg>
  );
}

export default function ScheduleTab({ schedules, setSchedules, loading, loadError, onRetry }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const [scheduleForm, setScheduleForm] = useState(EMPTY_SCHEDULE_FORM);
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState("");

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState(EMPTY_SCHEDULE_FORM);
  const [editError, setEditError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  const today = new Date();
  const [currentDate, setCurrentDate] = useState(
    () => new Date(today.getFullYear(), today.getMonth(), 1),
  );
  const [selectedDate, setSelectedDate] = useState(null);
  const [dayDetailDate, setDayDetailDate] = useState(null);
  const [showMonthPicker, setShowMonthPicker] = useState(false);

  const year = currentDate.getFullYear();
  const month = currentDate.getMonth();
  const cells = buildCalendarCells(year, month);

  const schedulesForDate = (dateStr) => schedules.filter((s) => s.date === dateStr);

  function changeMonth(delta) {
    setCurrentDate(new Date(year, month + delta, 1));
    setSelectedDate(null);
  }

  function toPayload(form) {
    return {
      title: form.title,
      date: form.date,
      category: form.category || null,
      location: form.location || null,
      memo: form.memo || null,
      startTime: form.startTime || null,
      endTime: form.endTime || null,
    };
  }

  function openAdd(prefillDate) {
    setScheduleForm({ ...EMPTY_SCHEDULE_FORM, date: prefillDate || "" });
    setAddError("");
    setModal("add-schedule");
  }

  async function handleAddSchedule() {
    const payload = toPayload(scheduleForm);
    if (!payload.title || !payload.date) {
      pushToast("제목과 날짜를 입력해 주세요", "warning");
      return;
    }
    setSubmitting(true);
    setAddError("");
    try {
      const created = await addMySchedule(church.id, payload);
      setSchedules((prev) => [...prev, created]);
      setModal(null);
    } catch {
      setAddError("일정 추가에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  function openEdit(item) {
    setEditingItem(item);
    setEditForm({
      date: item.date,
      startTime: item.startTime ?? "",
      endTime: item.endTime ?? "",
      title: item.title,
      category: item.category ?? "",
      location: item.location ?? "",
      memo: item.memo ?? "",
    });
    setEditError("");
  }

  function closeEdit() {
    setEditingItem(null);
    setEditError("");
  }

  async function handleUpdateSchedule() {
    const payload = toPayload(editForm);
    if (!payload.title || !payload.date) {
      pushToast("제목과 날짜를 입력해 주세요", "warning");
      return;
    }
    setSubmitting(true);
    setEditError("");
    try {
      const updated = await updateMySchedule(church.id, editingItem.id, payload);
      setSchedules((prev) =>
        prev.map((s) => (s.id === editingItem.id ? { ...s, ...payload, ...updated } : s)),
      );
      closeEdit();
    } catch {
      setEditError("일정 수정에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleDeleteSchedule() {
    if (!confirm("삭제하시겠습니까?")) return;
    setEditError("");
    setDeletingId(editingItem.id);
    try {
      await deleteMySchedule(church.id, editingItem.id);
      setSchedules((prev) => prev.filter((s) => s.id !== editingItem.id));
      closeEdit();
    } catch {
      setEditError("일정 삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setDeletingId(null);
    }
  }

  const selectedEvents = selectedDate ? schedulesForDate(selectedDate) : [];
  const dayDetailEvents = dayDetailDate ? schedulesForDate(dayDetailDate) : [];

  const body = loading ? (
    <div className="flex-1 flex items-center justify-center py-12">
      <BubbleLoader size="sm" />
    </div>
  ) : loadError ? (
    <div className="flex-1 flex flex-col items-center justify-center gap-3 py-12">
      <p className="text-body-5 text-grey-7">일정을 불러오지 못했습니다.</p>
      <button onClick={onRetry} className="text-body-5 text-primary underline">
        다시 시도
      </button>
    </div>
  ) : null;

  return (
    <>
      {/* ── Mobile ── */}
      <div className="md:hidden">
        <div className="flex items-center justify-between mb-3">
          <button
            type="button"
            onClick={() => setShowMonthPicker(true)}
            className="flex items-center gap-1.5 text-body-4 font-bold text-grey-11"
          >
            {year}년 {month + 1}월
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 9l6 6 6-6" />
            </svg>
          </button>
          <button
            type="button"
            onClick={() => openAdd()}
            className="bg-primary text-white text-body-5 font-semibold rounded-full px-4 py-2"
          >
            일정 추가
          </button>
        </div>

        {body ?? (
          <div className="border border-bluegrey-2 rounded-xl overflow-hidden">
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
                const dayItems = schedulesForDate(cell.dateStr);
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
                      {dayItems.slice(0, 2).map((item) => (
                        <ScheduleChip
                          key={item.id}
                          item={item}
                          className="px-1 text-[length:var(--size-8)] leading-[var(--size-13)]"
                        />
                      ))}
                      {dayItems.length > 2 && (
                        <span className="text-[length:var(--size-8)] leading-[var(--size-13)] text-grey-5 px-1">
                          +{dayItems.length - 2}
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:flex bg-white border border-grey-3 rounded-2xl p-8 flex-col min-h-[var(--size-750)]">
        <div className="flex items-center justify-between mb-6 shrink-0">
          <div className="flex items-center gap-3">
            <span className="text-body-3 font-bold text-grey-9">
              {year}년 {month + 1}월
            </span>
            <button
              onClick={() => changeMonth(-1)}
              aria-label="이전 달"
              className="w-8 h-8 rounded-full border border-bluegrey-3 flex items-center justify-center hover:bg-bluegrey-1 transition-colors"
            >
              <ChevronIcon dir="left" />
            </button>
            <button
              onClick={() => changeMonth(1)}
              aria-label="다음 달"
              className="w-8 h-8 rounded-full border border-bluegrey-3 flex items-center justify-center hover:bg-bluegrey-1 transition-colors"
            >
              <ChevronIcon dir="right" />
            </button>
          </div>
          <button
            onClick={() => openAdd()}
            className="bg-primary text-white text-body-5 rounded-full px-5 py-2 hover:bg-blue-8 transition-colors"
          >
            일정 추가
          </button>
        </div>

        {body ?? (
          <div className="flex-1 border border-bluegrey-3 rounded-xl overflow-hidden">
            <div className="grid grid-cols-7 border-b border-bluegrey-3 bg-bluegrey-1">
              {WEEKDAYS.map((w, i) => (
                <div
                  key={w}
                  className={`py-3 text-center text-body-5 font-semibold ${
                    i === 0 ? "text-red-400" : i === 6 ? "text-blue-6" : "text-bluegrey-7"
                  }`}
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
                      className="border-b border-r border-bluegrey-3 min-h-24 p-2"
                    >
                      <span className="text-body-4 text-grey-4">{cell.day}</span>
                    </div>
                  );
                }
                const dayItems = schedulesForDate(cell.dateStr);
                const isSelected = selectedDate === cell.dateStr;
                const isToday =
                  today.getFullYear() === year &&
                  today.getMonth() === month &&
                  today.getDate() === cell.day;
                return (
                  <div
                    key={cell.key}
                    onClick={() => setSelectedDate(cell.dateStr)}
                    className={`relative border-b border-r border-bluegrey-3 min-h-24 p-2 cursor-pointer transition-colors ${
                      isSelected
                        ? "bg-blue-1/60 outline outline-2 outline-dashed outline-blue-6 -outline-offset-2 z-10"
                        : "hover:bg-bluegrey-1"
                    }`}
                  >
                    <span
                      className={`inline-flex w-6 h-6 items-center justify-center text-body-4 rounded-full ${
                        isToday ? "bg-blue-8 text-white font-bold" : "text-grey-10"
                      }`}
                    >
                      {cell.day}
                    </span>
                    <div className="mt-1 flex flex-col gap-0.5">
                      {dayItems.slice(0, 2).map((item) => (
                        <ScheduleChip
                          key={item.id}
                          item={item}
                          className="text-body-5 px-1.5 py-0.5"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDate(cell.dateStr);
                          }}
                        />
                      ))}
                      {dayItems.length > 2 && (
                        <span className="text-body-5 text-grey-6 px-1">+{dayItems.length - 2}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {/* 데스크톱 — 날짜 선택 시 오른쪽에서 슬라이드되는 사이드바(교회행사 캘린더와 동일한 패턴) */}
      {selectedDate && (
        <div className="hidden md:block">
          <div
            className="fixed inset-0 bg-black/20 z-[60] animate-fadeIn"
            onClick={() => setSelectedDate(null)}
          />
          <div className="fixed right-0 top-0 bottom-0 w-full sm:w-[var(--size-400)] bg-white border-l border-bluegrey-3 overflow-hidden flex flex-col z-[70] animate-slideInRight">
            <div className="flex items-center justify-between border-b border-bluegrey-3 bg-bluegrey-1 sticky top-0 z-10 h-18 px-4 md:px-6 shadow-sm">
              <span className="text-body-4 font-semibold text-bluegrey-10">
                {formatKoreanDate(selectedDate)} 일정
              </span>
              <button
                onClick={() => setSelectedDate(null)}
                className="flex items-center justify-center w-6 h-6 text-grey-6 hover:text-grey-8 transition-colors"
                aria-label="닫기"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                >
                  <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
                </svg>
              </button>
            </div>
            <div className="flex-1 overflow-y-auto flex flex-col gap-2.5 p-4 md:p-6">
              {selectedEvents.length === 0 ? (
                <EmptyState message="일정이 없습니다." className="border-none" />
              ) : (
                selectedEvents.map((item) => (
                  <ScheduleRow key={item.id} item={item} onClick={() => openEdit(item)} />
                ))
              )}
            </div>
            <div className="p-4 md:p-6 border-t border-bluegrey-3 shrink-0">
              <button
                type="button"
                onClick={() => openAdd(selectedDate)}
                className="w-full bg-primary text-white rounded-xl py-3 text-body-4 font-bold hover:bg-blue-8 transition-colors"
              >
                이 날짜에 일정 추가
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 모바일 날짜 상세 전체화면 */}
      {dayDetailDate && (
        <div className="md:hidden fixed inset-0 z-[55] bg-white flex flex-col">
          <div className="flex items-center justify-between border-b border-bluegrey-2 px-5 h-14 shrink-0">
            <button
              type="button"
              onClick={() => setDayDetailDate(null)}
              aria-label="닫기"
              className="text-grey-8"
            >
              <svg
                width="22"
                height="22"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 12H5M12 19l-7-7 7-7" />
              </svg>
            </button>
            <h3 className="text-body-3 font-bold text-grey-11">
              {formatKoreanDate(dayDetailDate)}
            </h3>
            <span className="w-[var(--size-22)]" />
          </div>
          <div className="flex-1 overflow-y-auto px-5 flex flex-col gap-3 py-5">
            {dayDetailEvents.length > 0 ? (
              dayDetailEvents.map((item) => (
                <ScheduleRow key={item.id} item={item} onClick={() => openEdit(item)} />
              ))
            ) : (
              <EmptyState message="이 날은 등록된 일정이 없어요." />
            )}
          </div>
          <div className="p-5 shrink-0">
            <button
              type="button"
              onClick={() => openAdd(dayDetailDate)}
              className="w-full bg-primary text-white rounded-xl py-3.5 text-body-4 font-bold"
            >
              이 날짜에 일정 추가
            </button>
          </div>
        </div>
      )}

      {showMonthPicker && (
        <MonthPicker
          year={year}
          month={month}
          onApply={(y, m) => {
            setCurrentDate(new Date(y, m, 1));
            setSelectedDate(null);
            setShowMonthPicker(false);
          }}
          onClose={() => setShowMonthPicker(false)}
        />
      )}

      {modal === "add-schedule" && (
        <>
          {/* 모바일: 하단 시트 */}
          <div className="md:hidden">
            <MobileBottomSheet title="일정 추가" onClose={() => setModal(null)}>
              <ScheduleForm form={scheduleForm} setForm={setScheduleForm} />
              {addError && <p className="text-body-5 text-red-500 mt-3">{addError}</p>}
              <button
                onClick={handleAddSchedule}
                disabled={submitting}
                className="w-full bg-primary text-white rounded-xl py-3.5 text-body-4 font-bold mt-6 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {submitting ? "추가 중..." : "추가하기"}
              </button>
            </MobileBottomSheet>
          </div>
          {/* 데스크톱: 중앙 팝업 */}
          <div className="hidden md:block">
            <ModalOverlay onClose={() => setModal(null)}>
              <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-6">일정 추가</h3>
              <ScheduleForm form={scheduleForm} setForm={setScheduleForm} />
              {addError && <p className="text-body-5 text-red-500 mt-3">{addError}</p>}
              <div className="flex justify-end gap-3 mt-6">
                <button
                  onClick={() => setModal(null)}
                  className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 transition-colors"
                >
                  취소
                </button>
                <button
                  onClick={handleAddSchedule}
                  disabled={submitting}
                  className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "추가 중..." : "추가"}
                </button>
              </div>
            </ModalOverlay>
          </div>
        </>
      )}

      {editingItem && (
        <>
          {/* 모바일: 하단 시트 */}
          <div className="md:hidden">
            <MobileBottomSheet title="일정 수정" onClose={closeEdit}>
              <ScheduleForm form={editForm} setForm={setEditForm} />
              {editError && <p className="text-body-5 text-red-500 mt-3">{editError}</p>}
              <div className="flex gap-2.5 mt-6">
                <button
                  onClick={handleDeleteSchedule}
                  disabled={deletingId === editingItem.id}
                  className="flex-1 border border-red-300 text-red-500 rounded-xl py-3.5 text-body-4 font-bold hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deletingId === editingItem.id ? "삭제 중..." : "삭제"}
                </button>
                <button
                  onClick={handleUpdateSchedule}
                  disabled={submitting}
                  className="flex-1 bg-primary text-white rounded-xl py-3.5 text-body-4 font-bold hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "저장 중..." : "저장"}
                </button>
              </div>
            </MobileBottomSheet>
          </div>
          {/* 데스크톱: 중앙 팝업 */}
          <div className="hidden md:block">
            <ModalOverlay onClose={closeEdit}>
              <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-6">일정 수정</h3>
              <ScheduleForm form={editForm} setForm={setEditForm} />
              {editError && <p className="text-body-5 text-red-500 mt-3">{editError}</p>}
              <div className="flex justify-center gap-3 mt-6">
                <button
                  onClick={handleUpdateSchedule}
                  disabled={submitting}
                  className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {submitting ? "저장 중..." : "저장"}
                </button>
                <button
                  onClick={handleDeleteSchedule}
                  disabled={deletingId === editingItem.id}
                  className="border border-red-300 text-red-500 rounded-full px-6 py-2.5 text-body-4 hover:bg-red-50 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {deletingId === editingItem.id ? "삭제 중..." : "삭제"}
                </button>
              </div>
            </ModalOverlay>
          </div>
        </>
      )}
    </>
  );
}

/** 일정 입력 필드 묶음 — 추가(모바일 시트/데스크톱 팝업)·수정 모달이 전부 공유한다.
 * 버튼 영역은 세 곳이 서로 달라(단일 CTA/취소+추가/저장+삭제) 호출하는 쪽에서 그린다.
 * 분류/장소/메모/시작~종료 시간은 MySchedule 전용 필드로 받는다(백엔드 PR bfa8dd2,
 * 2026-12-05 — docs/backend-requests.md에선 해결 완료로 항목 자체를 삭제함). 하루 전
 * 알림은 알림 발송 자체가 별도 배치/푸시 인프라가 필요해 넣지 않았다. */
function ScheduleForm({ form, setForm }) {
  return (
    <div className="space-y-4">
      <InputField
        label="일정 이름"
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        placeholder="예) 구역 모임"
      />
      <div>
        <label className="block text-body-5 text-grey-7 mb-1">분류</label>
        <select
          value={form.category}
          onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
          className="w-full border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors"
        >
          <option value="">선택 안 함</option>
          {SCHEDULE_CATEGORIES.map((cat) => (
            <option key={cat} value={cat}>
              {cat}
            </option>
          ))}
        </select>
      </div>
      <InputField
        label="날짜"
        type="date"
        value={form.date}
        onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
      />
      <div className="grid grid-cols-2 gap-3">
        <InputField
          label="시작 시간"
          type="time"
          value={form.startTime}
          onChange={(e) => setForm((f) => ({ ...f, startTime: e.target.value }))}
        />
        <InputField
          label="종료 시간 (선택)"
          type="time"
          value={form.endTime}
          onChange={(e) => setForm((f) => ({ ...f, endTime: e.target.value }))}
        />
      </div>
      <InputField
        label="장소"
        value={form.location}
        onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
        placeholder="예) 2층 소그룹실"
      />
      <InputField
        label="메모 (선택)"
        value={form.memo}
        onChange={(e) => setForm((f) => ({ ...f, memo: e.target.value }))}
        placeholder="메모를 입력하세요"
      />
    </div>
  );
}
