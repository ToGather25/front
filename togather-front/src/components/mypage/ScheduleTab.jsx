import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { addMySchedule, updateMySchedule, deleteMySchedule } from "@/services/myPageService";
import { formatMonthDay, getWeekdayLabel, parseLocalDate } from "@/utils/date";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { Pagination, InputField, ModalOverlay, MobileBottomSheet, StatusBadge, FabButton } from "./shared";

function ddayLabel(dateStr) {
  const target = parseLocalDate(dateStr);
  if (!target) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const diff = Math.round((target - today) / 86400000);
  if (diff === 0) return "D-day";
  return diff > 0 ? `D-${diff}` : `D+${-diff}`;
}

function groupLabel(dateStr) {
  const d = parseLocalDate(dateStr);
  if (!d) return "";
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const isToday = d.getTime() === today.getTime();
  return `${isToday ? "오늘 " : ""}${d.getMonth() + 1}월 ${d.getDate()}일(${getWeekdayLabel(d.getDay())})`;
}

const PAGE_SIZE = 5;

const EMPTY_SCHEDULE_FORM = { date: "", startTime: "", endTime: "", title: "", location: "", memo: "" };

/** memo는 "장소 · 메모 · HH:mm[~HH:mm]" 관례로 저장된다(백엔드에 location/category/종료시간
 * 전용 필드가 없어 memo 하나로 합침 — docs/backend-requests.md §10에 필드 추가 요청해둠) —
 * 폼에서는 칸을 나눠 보여주되, 제출 시 다시 이 포맷으로 합쳐서 보낸다. */
function splitMemo(memo) {
  if (!memo) return { location: "", memo: "", startTime: "", endTime: "" };
  const parts = memo.split(" · ");
  const last = parts[parts.length - 1];
  const rangeMatch = last?.match(/^(\d{2}:\d{2})(?:~(\d{2}:\d{2}))?$/);
  let startTime = "";
  let endTime = "";
  if (rangeMatch) {
    parts.pop();
    [, startTime, endTime = ""] = rangeMatch;
  }
  const [location = "", ...rest] = parts;
  return { location, memo: rest.join(" · "), startTime, endTime };
}

export default function ScheduleTab({ schedules, setSchedules, loading, loadError, onRetry }) {
  const { church } = useChurch();
  const [scheduleForm, setScheduleForm] = useState(EMPTY_SCHEDULE_FORM);
  const [schedulePage, setSchedulePage] = useState(1);
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState("");

  const [editingItem, setEditingItem] = useState(null);
  const [editForm, setEditForm] = useState({ ...EMPTY_SCHEDULE_FORM, status: "참석 예정" });
  const [editError, setEditError] = useState("");
  const [deletingId, setDeletingId] = useState(null);

  function toPayload(form) {
    const timeRange = form.startTime ? (form.endTime ? `${form.startTime}~${form.endTime}` : form.startTime) : "";
    const memo = [form.location, form.memo, timeRange].filter(Boolean).join(" · ");
    return { title: form.title, date: form.date, memo };
  }

  async function handleAddSchedule() {
    const payload = toPayload(scheduleForm);
    if (!payload.title || !payload.date) return;
    setSubmitting(true);
    setAddError("");
    try {
      const created = await addMySchedule(church.id, payload);
      setSchedules((prev) => [...prev, created]);
      setScheduleForm(EMPTY_SCHEDULE_FORM);
      setSchedulePage(1);
      setModal(null);
    } catch {
      setAddError("일정 추가에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  function openEdit(item) {
    setEditingItem(item);
    const { location, memo, startTime, endTime } = splitMemo(item.memo);
    setEditForm({
      date: item.date,
      startTime,
      endTime,
      title: item.title,
      location,
      memo,
      status: item.status ?? "참석 예정",
    });
    setEditError("");
  }

  function closeEdit() {
    setEditingItem(null);
    setEditError("");
  }

  async function handleUpdateSchedule() {
    const payload = { ...toPayload(editForm), status: editForm.status };
    if (!payload.title || !payload.date) return;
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

  const pagedSchedules = schedules.slice((schedulePage - 1) * PAGE_SIZE, schedulePage * PAGE_SIZE);

  const groupedSchedules = [];
  for (const item of pagedSchedules) {
    const last = groupedSchedules[groupedSchedules.length - 1];
    if (last && last.date === item.date) last.items.push(item);
    else groupedSchedules.push({ date: item.date, items: [item] });
  }

  return (
    <>
      {/* ── Mobile ── */}
      <div className="md:hidden">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-body-3 font-bold text-grey-11">내 일정</h2>
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <BubbleLoader size="sm" />
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 py-12">
            <p className="text-body-5 text-grey-7">일정을 불러오지 못했습니다.</p>
            <button onClick={onRetry} className="text-body-5 text-primary underline">
              다시 시도
            </button>
          </div>
        ) : schedules.length === 0 ? (
          <EmptyState message="등록된 일정이 없습니다." className="min-h-40" />
        ) : (
          <>
            <div className="space-y-5">
              {groupedSchedules.map((group) => (
                <div key={group.date}>
                  <p className="text-body-6 font-semibold text-grey-7 mb-2">{groupLabel(group.date)}</p>
                  <div className="space-y-2.5">
                    {group.items.map((item) => {
                      const { location, startTime, endTime } = splitMemo(item.memo);
                      return (
                        <button
                          type="button"
                          key={item.id}
                          onClick={() => openEdit(item)}
                          className="w-full flex items-center gap-3 bg-white rounded-xl p-3.5 shadow-[0_0_8px_rgba(0,0,0,0.08)] text-left"
                        >
                          <span className="shrink-0 text-body-5 font-medium text-grey-6 w-10 flex flex-col items-center leading-none">
                            {startTime ? (
                              <>
                                <span>{startTime}</span>
                                {endTime && (
                                  <>
                                    <span>~</span>
                                    <span>{endTime}</span>
                                  </>
                                )}
                              </>
                            ) : "-"}
                          </span>
                          <div className="flex-1 min-w-0">
                            <p className="text-body-4 font-semibold text-grey-10 truncate">{item.title}</p>
                            {location && (
                              <p className="text-body-6 text-grey-5 truncate mt-0.5">{location}</p>
                            )}
                          </div>
                          <span className="shrink-0 text-body-6 font-bold text-primary">
                            {ddayLabel(item.date)}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
            <Pagination
              total={schedules.length}
              perPage={PAGE_SIZE}
              current={schedulePage}
              onChange={setSchedulePage}
            />
          </>
        )}

        <FabButton ariaLabel="일정 추가" onClick={() => setModal("add-schedule")} />
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:flex bg-white border border-grey-3 rounded-2xl p-8 flex-col min-h-[750px]">
        <div className="flex items-center justify-between mb-6 shrink-0">
          <h2 className="text-sub-tit-4 font-bold text-grey-11">내 일정</h2>
          <button
            onClick={() => setModal("add-schedule")}
            className="bg-primary text-white text-body-5 rounded-full px-5 py-2 hover:bg-blue-8 transition-colors"
          >
            일정 추가
          </button>
        </div>

        {loading ? (
          <div className="flex-1 flex items-center justify-center">
            <BubbleLoader size="sm" />
          </div>
        ) : loadError ? (
          <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
            <p className="text-body-4 text-grey-7">일정을 불러오지 못했습니다.</p>
            <button onClick={onRetry} className="text-body-4 text-primary underline">
              다시 시도
            </button>
          </div>
        ) : schedules.length === 0 ? (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-body-4 text-grey-5">등록된 일정이 없습니다.</p>
          </div>
        ) : (
          <>
            <div className="flex-1 space-y-3">
              {pagedSchedules.map((item) => {
                const d = parseLocalDate(item.date);
                return (
                  <button
                    type="button"
                    key={item.id}
                    onClick={() => openEdit(item)}
                    className="w-full flex items-center gap-4 border border-bluegrey-3 hover:bg-grey-1 rounded-2xl pl-4 pr-5 py-3 text-left transition-colors"
                  >
                    <div className="shrink-0 w-[72px] rounded-xl border border-bluegrey-3 bg-white py-2.5 text-center">
                      <p className="text-body-4 font-bold text-primary">
                        {formatMonthDay(item.date).replace("/", ".")}
                      </p>
                      <p className="text-body-5 text-primary">{d ? getWeekdayLabel(d.getDay()) : ""}</p>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-body-4 font-semibold text-grey-10">{item.title}</p>
                      {item.memo && <p className="text-body-5 text-grey-6 mt-0.5">{item.memo}</p>}
                    </div>
                    <StatusBadge status={item.status ?? "참석 예정"} />
                  </button>
                );
              })}
            </div>
            <div className="shrink-0">
              <Pagination
                total={schedules.length}
                perPage={PAGE_SIZE}
                current={schedulePage}
                onChange={setSchedulePage}
              />
            </div>
          </>
        )}
      </div>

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
        <ModalOverlay onClose={closeEdit}>
          <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-6">일정 수정</h3>
          <ScheduleForm form={editForm} setForm={setEditForm}>
            <div className="flex items-center justify-between pt-2">
              <label className="text-body-5 text-grey-7">참석 여부</label>
              <input
                type="checkbox"
                checked={editForm.status === "참석 예정"}
                onChange={(e) =>
                  setEditForm((f) => ({
                    ...f,
                    status: e.target.checked ? "참석 예정" : "미정",
                  }))
                }
                className="w-4 h-4 rounded border-grey-4 text-primary focus:ring-primary"
              />
            </div>
          </ScheduleForm>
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
      )}
    </>
  );
}

/** 일정 입력 필드 묶음 — 추가(모바일 시트/데스크톱 팝업)·수정 모달이 전부 공유한다.
 * 버튼 영역은 세 곳이 서로 달라(단일 CTA/취소+추가/저장+삭제) 호출하는 쪽에서 그린다.
 * children은 수정 모달의 "참석 여부" 체크박스처럼 폼에만 있는 추가 필드용 슬롯이다.
 * 장소/메모를 분리하고 시간을 시작~종료로 받을 수 있게 했지만, 분류(예배/모임/기도/상담/기타)·
 * 하루 전 알림은 백엔드에 저장할 필드가 아직 없어 넣지 않았다 — docs/backend-requests.md §10 참고. */
function ScheduleForm({ form, setForm, children }) {
  return (
    <div className="space-y-4">
      <InputField
        label="일정 이름"
        value={form.title}
        onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
        placeholder="예) 구역 모임"
      />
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
        label="장소 (선택)"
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
      {children}
    </div>
  );
}
