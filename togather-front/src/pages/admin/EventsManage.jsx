import MemberNameLink from "@/components/common/MemberNameLink";
import { useState, useRef, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import {
  getEvents,
  createEvent,
  updateEvent,
  deleteEvent,
  getEventRegistrations,
} from "@/services/eventsService";
import { getCommunities } from "@/services/galleryService";
import {
  buildEventCategories,
  getDepartmentStyle,
} from "@/config/events.config";
import { formatDotDate, formatTimeRange } from "@/utils/date";
import { getRegistrationState } from "@/utils/eventStatus";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import IcoClose from "@/assets/web-icon/popup-close.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import NumberedPagination from "@/components/common/NumberedPagination";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useModalLeaveGuard } from "@/hooks/useLeaveGuard";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import DatePicker, { DatePickerPopover } from "@/components/ui/DatePicker";

const inputCls =
  "w-full border border-grey-3 rounded-xl pl-4 pr-8 py-2.5 text-body-5 md:text-body-4 focus:outline-none focus:border-primary";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";
const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;
const HHMM_RE = /^([01]\d|2[0-3]):[0-5]\d$/;

/** 숫자만 입력해도 그룹(예: 날짜는 [4,2,2], 시간은 [2,2])이 채워질 때마다 구분자를
 * 자동으로 끼워 넣어, 사용자가 "-"나 ":"를 직접 타이핑하지 않아도 다음 칸으로 넘어간
 * 것처럼 보이게 한다. 구분자 자리에서 backspace로 지우면(숫자 개수는 그대로인데
 * 문자열만 한 글자 짧아짐) 그 앞 숫자까지 같이 지워 실제로 한 글자 지워진 것처럼 동작한다. */
function formatDigitGroups(raw, prevValue, groupSizes, separator) {
  const maxDigits = groupSizes.reduce((a, b) => a + b, 0);
  let digits = raw.replace(/\D/g, "").slice(0, maxDigits);
  const prevDigits = (prevValue || "").replace(/\D/g, "");
  if (
    raw.length < (prevValue || "").length &&
    digits.length === prevDigits.length
  ) {
    digits = digits.slice(0, -1);
  }
  const parts = [];
  let i = 0;
  for (const size of groupSizes) {
    if (i >= digits.length) break;
    parts.push(digits.slice(i, i + size));
    i += size;
  }
  return parts.join(separator);
}

/** 날짜 입력 — 텍스트로 직접 타이핑도 되고(ISO YYYY-MM-DD, 네이티브 picker가 타이핑
 * 중간에 값을 가로채 입력이 막히는 문제를 피한다), 옆 달력 아이콘을 누르면 테마 적용된
 * 커스텀 캘린더가 열려 고른 값이 같은 입력란에 채워진다. */
function EventDateField({ label, value, onChange, ariaLabel }) {
  const [open, setOpen] = useState(false);
  const wrapRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    function onClickOutside(e) {
      if (wrapRef.current && !wrapRef.current.contains(e.target)) setOpen(false);
    }
    document.addEventListener("mousedown", onClickOutside);
    return () => document.removeEventListener("mousedown", onClickOutside);
  }, [open]);

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="relative" ref={wrapRef}>
        <input
          type="text"
          inputMode="numeric"
          className={`${inputCls} pr-9`}
          value={value}
          onChange={(e) =>
            onChange(formatDigitGroups(e.target.value, value, [4, 2, 2], "-"))
          }
          placeholder="YYYY-MM-DD"
          aria-label={ariaLabel}
        />
        <button
          type="button"
          onClick={() => setOpen((o) => !o)}
          aria-label={`${ariaLabel} 선택`}
          aria-expanded={open}
          className="absolute right-2 top-1/2 -translate-y-1/2 text-grey-5 hover:text-primary transition-colors"
        >
          <svg
            width="16"
            height="16"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            viewBox="0 0 24 24"
          >
            <rect x="3" y="4" width="18" height="18" rx="2" />
            <path d="M3 9h18M8 2v4M16 2v4" />
          </svg>
        </button>
        {open && (
          <DatePickerPopover
            selected={ISO_DATE_RE.test(value) ? value : undefined}
            onSelect={(iso) => {
              onChange(iso);
              setOpen(false);
            }}
          />
        )}
      </div>
    </div>
  );
}

/** 시간 입력 — 텍스트 직접 입력(HH:MM) + 네이티브 시간 피커 + "미정" 중 하나를 고른다.
 * 아직 시간이 정해지지 않은 행사가 많다는 요청에 따라, "미정"을 누르면 값을 비우고
 * (저장 시 null) 버튼이 활성 표시된다 — 다시 시간을 입력/선택하면 자동으로 해제된다. */
function EventTimeField({ label, value, onChange, ariaLabel }) {
  const pickerRef = useRef(null);
  const isUndecided = value === "";

  function handlePick(e) {
    if (!e.target.value) return;
    onChange(e.target.value);
  }

  return (
    <div>
      <label className={labelCls}>{label}</label>
      <div className="flex items-center gap-1.5">
        <div className="relative flex-1">
          <input
            type="text"
            inputMode="numeric"
            className={`${inputCls} pr-9`}
            value={value}
            onChange={(e) =>
              onChange(formatDigitGroups(e.target.value, value, [2, 2], ":"))
            }
            placeholder="HH:MM"
            aria-label={ariaLabel}
          />
          <button
            type="button"
            onClick={() => pickerRef.current?.showPicker?.()}
            aria-label={`${ariaLabel} 선택`}
            className="absolute right-2 top-1/2 -translate-y-1/2 text-grey-5 hover:text-primary transition-colors"
          >
            <svg
              width="16"
              height="16"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.8"
              viewBox="0 0 24 24"
            >
              <circle cx="12" cy="12" r="9" />
              <path strokeLinecap="round" d="M12 7v5l3 3" />
            </svg>
          </button>
          <input
            ref={pickerRef}
            type="time"
            value={HHMM_RE.test(value) ? value : ""}
            onChange={handlePick}
            tabIndex={-1}
            aria-hidden="true"
            className="sr-only"
          />
        </div>
        <button
          type="button"
          onClick={() => onChange("")}
          aria-pressed={isUndecided}
          aria-label={`${ariaLabel} 미정`}
          className={`shrink-0 px-3 py-2.5 rounded-xl text-body-5 font-semibold border transition-colors ${
            isUndecided
              ? "bg-primary text-white border-primary"
              : "border-grey-3 text-grey-7 hover:border-primary hover:text-primary"
          }`}
        >
          미정
        </button>
      </div>
    </div>
  );
}

function emptyForm(categories) {
  return {
    title: "",
    department: categories[0],
    date: "",
    startTime: "",
    endTime: "",
    location: "",
    description: "",
    imageUrl: "",
    canRegister: false,
    capacity: "",
    registrationStart: "",
    registrationEnd: "",
  };
}

function toFormState(event, categories) {
  if (!event) return emptyForm(categories);
  return {
    ...event,
    startTime: event.startTime ?? "",
    endTime: event.endTime ?? "",
    imageUrl: event.imageUrl ?? "",
    capacity: event.capacity ?? "",
    registrationStart: event.registrationStart ?? "",
    registrationEnd: event.registrationEnd ?? "",
  };
}

function EventFormModal({ event, categories, onClose, onSave, saving }) {
  const isEdit = !!event;
  const [form, setForm] = useState(toFormState(event, categories));
  const [fieldError, setFieldError] = useState("");
  const { isDirty } = useFormDirty([form]);
  const { requestClose, leaveGuardModal } = useModalLeaveGuard(
    isDirty,
    onClose,
  );

  const set = (key) => (e) =>
    setForm((prev) => ({
      ...prev,
      [key]: e.target.type === "checkbox" ? e.target.checked : e.target.value,
    }));

  const handleSubmit = () => {
    if (!form.title.trim() || !form.date) return;
    if (!ISO_DATE_RE.test(form.date)) {
      setFieldError("일정 날짜는 YYYY-MM-DD 형식으로 입력해 주세요.");
      return;
    }
    if (form.startTime && !HHMM_RE.test(form.startTime)) {
      setFieldError(
        "시작 시간은 HH:MM 형식으로 입력하거나 미정으로 남겨주세요.",
      );
      return;
    }
    if (form.endTime && !HHMM_RE.test(form.endTime)) {
      setFieldError(
        "종료 시간은 HH:MM 형식으로 입력하거나 미정으로 남겨주세요.",
      );
      return;
    }
    setFieldError("");
    onSave({
      ...form,
      startTime: form.startTime || null,
      endTime: form.endTime || null,
      imageUrl: form.imageUrl || null,
      capacity: form.capacity === "" ? null : Number(form.capacity),
      registrationStart: form.registrationStart || null,
      registrationEnd: form.registrationEnd || null,
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[var(--size-640)] md:max-h-[90vh] overflow-y-auto shadow-2xl">
        {leaveGuardModal}
        <MobilePageHeader
          title={isEdit ? "일정 수정" : "새 일정 등록"}
          onBack={requestClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <h3 className="hidden md:block mb-6 text-sub-tit-4 font-bold text-grey-11">
          {isEdit ? "일정 수정" : "새 일정 등록"}
        </h3>
        <div className="px-5 pb-5 md:p-0">
          <div className="flex flex-col gap-4">
            <div>
              <label className={labelCls}>일정명</label>
              <input
                className={inputCls}
                value={form.title}
                onChange={set("title")}
                placeholder="일정명"
              />
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              <div>
                <label className={labelCls}>주최 부서</label>
                <select
                  className={`${inputCls} bg-white`}
                  value={form.department}
                  onChange={set("department")}
                >
                  {categories.map((c) => (
                    <option key={c}>{c}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className={labelCls}>장소</label>
                <input
                  className={inputCls}
                  value={form.location}
                  onChange={set("location")}
                  placeholder="장소"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
              <EventDateField
                label="일정 날짜"
                ariaLabel="일정 날짜"
                value={form.date}
                onChange={(v) => setForm((prev) => ({ ...prev, date: v }))}
              />
              <EventTimeField
                label="시작 시간"
                ariaLabel="시작 시간"
                value={form.startTime}
                onChange={(v) => setForm((prev) => ({ ...prev, startTime: v }))}
              />
              <EventTimeField
                label="종료 시간"
                ariaLabel="종료 시간"
                value={form.endTime}
                onChange={(v) => setForm((prev) => ({ ...prev, endTime: v }))}
              />
            </div>
            {fieldError && (
              <p className="text-body-5 text-red-500 -mt-2">{fieldError}</p>
            )}

            <div>
              <label className={labelCls}>상세 내용</label>
              <textarea
                rows={6}
                className={`${inputCls} resize-none`}
                value={form.description}
                onChange={set("description")}
                placeholder="일정 내용을 입력하세요"
              />
              <p className="text-body-5 text-grey-5 mt-1">
                줄바꿈은 그대로 반영됩니다.
              </p>
            </div>

            <ImageUploadField
              id="event-image"
              label="대표 이미지"
              value={form.imageUrl}
              onChange={(url) =>
                setForm((prev) => ({ ...prev, imageUrl: url }))
              }
              hint="* 비워두면 기본 배너가 표시됩니다"
            />

            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={form.canRegister}
                onChange={set("canRegister")}
                className="w-4 h-4 accent-primary"
              />
              <span className="text-body-5 md:text-body-4 text-grey-8">
                신청 받기
              </span>
            </label>

            {form.canRegister && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-4 pl-6 border-l-2 border-grey-2">
                <div>
                  <label className={labelCls}>정원</label>
                  <input
                    type="number"
                    min="0"
                    className={inputCls}
                    value={form.capacity}
                    onChange={set("capacity")}
                    placeholder="비우면 제한 없음"
                  />
                </div>
                <div>
                  <label className={labelCls}>신청 시작일</label>
                  <DatePicker value={form.registrationStart} onChange={set("registrationStart")} />
                </div>
                <div>
                  <label className={labelCls}>신청 마감일</label>
                  <DatePicker value={form.registrationEnd} onChange={set("registrationEnd")} />
                </div>
              </div>
            )}
          </div>

          <div className="flex gap-3 justify-end mt-6">
            <button
              onClick={requestClose}
              className="px-6 py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
            >
              취소
            </button>
            <button
              disabled={saving}
              onClick={handleSubmit}
              className="px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 disabled:opacity-60 transition-colors"
            >
              {saving ? "저장 중..." : isEdit ? "저장" : "등록"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function EventRegistrationsModal({ event, onClose }) {
  const { church } = useChurch();
  const {
    data: registrations = [],
    loading,
    error,
  } = useFetch(
    () => getEventRegistrations(church.id, event.id),
    [church.id, event.id],
    [],
  );

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] overflow-y-auto shadow-2xl">
        <MobilePageHeader
          title={`${event.title} 신청자 명단`}
          onBack={onClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <div className="hidden md:flex items-center gap-1 mb-6">
          <h3 className="flex-1 text-sub-tit-4 font-bold text-grey-11">
            {event.title} 신청자 명단
          </h3>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
            type="button"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>
        <div className="px-5 pb-5 md:p-0">
          {loading ? (
            <div className="flex justify-center py-8">
              <BubbleLoader size="sm" />
            </div>
          ) : error ? (
            <div className="text-center py-8">
              <p className="text-body-5 md:text-body-4 text-grey-5 mb-2">
                신청자 명단을 불러오지 못했습니다.
              </p>
            </div>
          ) : registrations.length === 0 ? (
            <p className="text-body-5 md:text-body-4 text-grey-5 text-center py-8">
              신청자가 없습니다.
            </p>
          ) : (
            <ul className="flex flex-col gap-2">
              {registrations.map((r, i) => (
                <li
                  key={i}
                  className="flex items-center justify-between px-4 py-2.5 rounded-xl border border-grey-2"
                >
                  <span className="text-body-5 md:text-body-4 text-grey-9">
                    <MemberNameLink memberId={r.memberId} name={r.name} />
                  </span>
                  <span className="text-body-5 text-grey-6">
                    {r.contact ?? r.phone ?? "-"}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}

const GRID_COLS = "var(--grid-admin-events-desktop)";

const STATUS_BADGE = {
  open: "bg-blue-1 text-blue-8",
  not_yet_open: "bg-grey-2 text-grey-6",
  full: "bg-grey-2 text-grey-6",
  closed: "bg-grey-2 text-grey-6",
};

const ADMIN_STATUS_LABEL = {
  open: "신청가능",
  not_yet_open: "신청예정",
  full: "정원마감",
  closed: "신청마감",
};

export default function EventsManage() {
  const { church } = useChurch();
  const {
    data: events = [],
    loading,
    refetch,
  } = useFetch(() => getEvents(church.id), [church.id], []);
  const { data: communities = [] } = useFetch(
    () => getCommunities(church.id),
    [church.id],
    [],
  );
  const categories = buildEventCategories(communities);
  const [tab, setTab] = useState("전체");
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [modal, setModal] = useState(null); // null | "new" | event
  const [saving, setSaving] = useState(false);
  const [registrationsFor, setRegistrationsFor] = useState(null); // null | event
  const pushToast = useToast();

  const filtered = events
    .filter((e) => tab === "전체" || e.department === tab)
    .filter(
      (e) =>
        (e.title ?? "").includes(search) || (e.location ?? "").includes(search),
    )
    .sort((a, b) => (a.date < b.date ? 1 : -1));
  const PAGE_SIZE = 10;
  const pagedFiltered = filtered.slice(
    (page - 1) * PAGE_SIZE,
    page * PAGE_SIZE,
  );

  function handleTabChange(t) {
    setTab(t);
    setPage(1);
  }

  function handleSearchChange(value) {
    setSearch(value);
    setPage(1);
  }

  async function handleSave(form) {
    setSaving(true);
    try {
      if (form.id) await updateEvent(church.id, form.id, form);
      else await createEvent(church.id, form);
      await refetch();
      setModal(null);
    } catch {
      pushToast("저장에 실패했습니다.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id) {
    if (!confirm("삭제하시겠습니까?")) return;
    try {
      await deleteEvent(church.id, id);
      await refetch();
    } catch (err) {
      if (err.response?.data?.code === "EV003") {
        pushToast("신청 이력이 있는 일정은 삭제할 수 없습니다.", "error");
      } else {
        pushToast("삭제에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
      }
    }
  }

  return (
    <div>
      {modal && (
        <EventFormModal
          event={modal === "new" ? null : modal}
          categories={categories}
          onClose={() => setModal(null)}
          onSave={handleSave}
          saving={saving}
        />
      )}
      {registrationsFor && (
        <EventRegistrationsModal
          event={registrationsFor}
          onClose={() => setRegistrationsFor(null)}
        />
      )}

      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          교회일정 관리
        </h1>
        <button
          onClick={() => setModal("new")}
          className="px-3.5 py-2 md:px-5 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors flex items-center gap-2"
        >
          일정 등록
        </button>
      </div>

      {/* Filter row */}
      <div className="flex flex-col lg:flex-row lg:items-center gap-3 mb-4">
        <div className="flex gap-2 overflow-x-auto">
          {["전체", ...categories].map((t) => (
            <button
              key={t}
              onClick={() => handleTabChange(t)}
              className={`shrink-0 whitespace-nowrap px-4 py-2 rounded-full text-body-5 font-medium transition-colors ${
                t === tab
                  ? "bg-primary text-white"
                  : "bg-white border border-grey-3 text-grey-7 hover:border-primary hover:text-primary"
              }`}
            >
              {t}
            </button>
          ))}
        </div>
        <div className="lg:ml-auto relative">
          <input
            className="border border-grey-3 bg-white rounded-xl pl-9 pr-4 py-2 text-body-5 md:text-body-4 text-grey-9 focus:outline-none focus:border-primary w-full lg:w-64"
            placeholder="일정명 / 장소 검색"
            value={search}
            onChange={(e) => handleSearchChange(e.target.value)}
          />
          <img
            src={IcoSearch}
            className="absolute left-3 top-1/2 -translate-y-1/2 w-[var(--size-14)] h-[var(--size-14)]"
            alt=""
          />
        </div>
      </div>

      {loading ? (
        <div className="flex justify-center py-16">
          <BubbleLoader size="sm" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white rounded-2xl border border-grey-2 py-16 text-center text-grey-5 text-body-5 md:text-body-3">
          등록된 일정이 없습니다.
        </div>
      ) : (
        <>
          {/* 모바일: 카드 목록 */}
          <div
            className="md:hidden flex flex-col gap-2.5"
            data-testid="events-mobile-cards"
          >
            {pagedFiltered.map((e) => {
              const ds = getDepartmentStyle(e.department, categories.slice(2));
              const regState = getRegistrationState(e);
              return (
                <div
                  key={e.id}
                  className="bg-white rounded-xl border border-grey-2 p-4"
                >
                  <div className="flex items-center gap-2 mb-1.5">
                    <span
                      className={`shrink-0 text-body-6 font-bold px-1.5 py-0.5 rounded ${ds.chip}`}
                    >
                      {e.department}
                    </span>
                    <span className="flex-1 min-w-0 truncate text-body-5 font-semibold text-grey-10">
                      {e.title}
                    </span>
                  </div>
                  <div className="flex flex-col gap-0.5 text-body-6 text-grey-6 mb-3">
                    <span>
                      {formatDotDate(e.date)}
                      {e.startTime &&
                        ` · ${formatTimeRange(e.startTime, e.endTime)}`}
                    </span>
                    <span>{e.location || "장소 미정"}</span>
                    {e.canRegister && (
                      <span>
                        신청 {ADMIN_STATUS_LABEL[regState.status] ?? "-"} ·{" "}
                        {e.registeredCount ?? 0}
                        {typeof e.capacity === "number"
                          ? ` / ${e.capacity}명`
                          : "명"}
                      </span>
                    )}
                  </div>
                  <div className="flex gap-1.5">
                    <button
                      type="button"
                      onClick={() => setRegistrationsFor(e)}
                      disabled={!e.canRegister}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
                    >
                      신청자
                    </button>
                    <button
                      type="button"
                      onClick={() => setModal(e)}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                    >
                      수정
                    </button>
                    <button
                      type="button"
                      onClick={() => handleDelete(e.id)}
                      className="flex-1 px-3 py-1.5 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-red-400 hover:text-red-500 transition-colors"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* 데스크톱: 표 */}
          <div
            className="hidden md:block bg-white rounded-2xl border border-grey-2 overflow-hidden"
            data-testid="events-desktop-table"
          >
            <div
              className="grid whitespace-nowrap text-body-5 font-semibold text-grey-7 bg-grey-1 border-b border-grey-2 px-6 py-3"
              style={{ gridTemplateColumns: GRID_COLS }}
            >
              <span className="text-center">No</span>
              <span className="text-center">부서</span>
              <span className="pl-2">일정명</span>
              <span>장소</span>
              <span className="text-center">일시</span>
              <span className="text-center">신청</span>
              <span className="text-center">관리</span>
            </div>
            {pagedFiltered.map((e, i) => {
              const ds = getDepartmentStyle(e.department, categories.slice(2));
              const regState = getRegistrationState(e);
              return (
                <div
                  key={e.id}
                  className={`grid items-center px-6 py-3.5 hover:bg-grey-1 transition-colors ${
                    i < pagedFiltered.length - 1 ? "border-b border-grey-2" : ""
                  }`}
                  style={{ gridTemplateColumns: GRID_COLS }}
                >
                  <span className="text-body-5 text-grey-5 text-center">
                    {(page - 1) * PAGE_SIZE + i + 1}
                  </span>
                  <span className="min-w-0 flex justify-center">
                    <span
                      className={`truncate max-w-full text-body-5 font-bold px-2 py-0.5 rounded ${ds.chip}`}
                    >
                      {e.department}
                    </span>
                  </span>
                  <span className="min-w-0 pl-2 text-body-4 text-grey-9 truncate pr-4">
                    {e.title}
                  </span>
                  <span className="min-w-0 text-body-5 text-grey-6 truncate pr-2">
                    {e.location}
                  </span>
                  <span className="min-w-0 text-body-5 text-grey-6 text-center leading-tight">
                    {formatDotDate(e.date)}
                    {e.startTime && (
                      <>
                        <br />
                        {formatTimeRange(e.startTime, e.endTime)}
                      </>
                    )}
                  </span>
                  <span className="min-w-0 text-center">
                    {e.canRegister ? (
                      <div className="flex flex-col items-center gap-0.5">
                        <span
                          className={`truncate max-w-full text-body-5 font-semibold px-2 py-0.5 rounded-full ${STATUS_BADGE[regState.status] ?? STATUS_BADGE.closed}`}
                        >
                          {ADMIN_STATUS_LABEL[regState.status] ?? "-"}
                        </span>
                        <span className="text-[length:var(--size-11)] text-grey-5 truncate max-w-full">
                          {e.registeredCount ?? 0}
                          {typeof e.capacity === "number"
                            ? ` / ${e.capacity}명`
                            : "명"}
                        </span>
                      </div>
                    ) : (
                      <span className="text-body-5 text-grey-4">-</span>
                    )}
                  </span>
                  <div className="flex gap-1.5 justify-center">
                    <button
                      onClick={() => setRegistrationsFor(e)}
                      disabled={!e.canRegister}
                      className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:hover:border-grey-3 disabled:hover:text-grey-7"
                    >
                      신청자
                    </button>
                    <button
                      onClick={() => setModal(e)}
                      className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-primary hover:text-primary transition-colors"
                    >
                      수정
                    </button>
                    <button
                      onClick={() => handleDelete(e.id)}
                      className="px-2.5 py-1 rounded-lg border border-grey-3 text-body-5 text-grey-7 hover:border-red-400 hover:text-red-500 transition-colors"
                    >
                      삭제
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          <NumberedPagination
            total={filtered.length}
            perPage={PAGE_SIZE}
            current={page}
            onChange={setPage}
          />
        </>
      )}
    </div>
  );
}
