import { useState } from "react";
import { useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useAuth } from "@/contexts/auth";
import { useToast } from "@/contexts/ToastContext";
import { registerForEvent } from "@/services/eventsService";
import { getDepartmentStyle } from "@/config/events.config";
import { formatShortDateWithWeekday, formatTimeRange, formatDday } from "@/utils/date";
import {
  getRegistrationState,
  getRegistrationMessage,
  REG_BTN_TONE,
  REG_STATUS,
  REGISTER_ERROR_MESSAGES,
} from "@/utils/eventStatus";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import MobilePageHeader from "@/components/common/MobilePageHeader";

const inputCls =
  "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";

function Icon({ d, size = 18, strokeWidth = 1.8, className = "", fill = "none" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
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

function InfoRow({ icon, label, children }) {
  return (
    <div className="grid grid-cols-[var(--grid-event-detail-row)] gap-2.5 py-3 border-t border-bluegrey-1 first:border-t-0 text-body-5">
      <Icon d={icon} className="text-primary mt-0.5" />
      <dt className="text-grey-6">{label}</dt>
      <dd className="font-medium text-grey-11">{children}</dd>
    </div>
  );
}

/** 신청 마감 D-day + 마감일 배지. 신청을 받지 않거나 마감일이 없거나 이미 지났으면 숨김 */
function DeadlineBadges({ event }) {
  if (!event.canRegister || !event.registrationEnd) return null;
  const dday = formatDday(event.registrationEnd);
  if (!dday) return null;
  return (
    <div className="flex items-center gap-1.5">
      <span className="px-2 py-1 rounded-md bg-orange/20 text-orange text-caption-smaller font-semibold">
        신청 마감 {dday}
      </span>
      <span className="px-2 py-1 rounded-md bg-bluegrey-1 text-grey-6 text-caption-smaller">
        {formatShortDateWithWeekday(event.registrationEnd)} 마감
      </span>
    </div>
  );
}

function DetailView({ event, onGoToForm }) {
  const navigate = useNavigate();
  const { currentUser } = useAuth();
  const pushToast = useToast();
  const [liked, setLiked] = useState(false);
  const [showLoginModal, setShowLoginModal] = useState(false);

  const ds = getDepartmentStyle(event.department);
  const regState = getRegistrationState(event);
  const showCta = regState.status !== REG_STATUS.NONE;
  const registered = !!event.isRegistered;
  const label = registered ? "신청완료" : regState.label;
  const disabled = registered || regState.disabled;
  const tone = registered ? REG_BTN_TONE[REG_STATUS.CLOSED] : REG_BTN_TONE[regState.status];

  const handleCtaClick = () => {
    if (disabled) {
      const message = getRegistrationMessage(regState);
      if (message) pushToast(message, "error");
      return;
    }
    if (!currentUser) {
      setShowLoginModal(true);
      return;
    }
    onGoToForm();
  };

  async function handleShare() {
    const shareData = { title: event.title, url: window.location.href };
    try {
      if (navigator.share) await navigator.share(shareData);
      else await navigator.clipboard.writeText(shareData.url);
    } catch {
      // 사용자가 공유를 취소한 경우 등은 무시
    }
  }

  return (
    <div className="pb-24">
      <header className="h-14 grid grid-cols-[var(--grid-mobile-header)] items-center px-2 border-b border-bluegrey-2">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="뒤로"
          className="w-9 h-9 flex items-center justify-center text-grey-9"
        >
          <Icon d="M15 18l-6-6 6-6" size={22} strokeWidth={2} />
        </button>
        <h2 className="text-center text-body-3 font-bold text-grey-11">일정 상세</h2>
        <button
          type="button"
          onClick={handleShare}
          aria-label="공유하기"
          className="w-9 h-9 flex items-center justify-center text-grey-9 justify-self-end"
        >
          <Icon d="M4 12v7a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-7M16 6l-4-4-4 4M12 2v13" size={20} />
        </button>
      </header>

      <div className="px-5 pt-4 flex flex-col gap-1.5">
        <span className={`self-start px-2.5 py-1 rounded-md text-caption font-semibold ${ds.chip}`}>
          {event.department}
        </span>
        <h1 className="text-sub-tit-2 font-bold text-grey-11 leading-snug">{event.title}</h1>
        <p className="text-body-5 text-grey-6">
          {event.department}
          {event.createdAt && ` · ${formatShortDateWithWeekday(event.createdAt.slice(0, 10))} 등록`}
        </p>
        <DeadlineBadges event={event} />
      </div>

      <dl className="mx-5 mt-4 border border-bluegrey-2 rounded-xl px-4">
        <InfoRow
          icon="M4 10h16M8.5 3.5v4M15.5 3.5v4M4 5.5h16v14a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 19.5z"
          label="일시"
        >
          {formatShortDateWithWeekday(event.date)}
          {event.startTime && (
            <span className="block text-grey-7 font-normal">
              {formatTimeRange(event.startTime, event.endTime)}
            </span>
          )}
        </InfoRow>
        {event.location && (
          <InfoRow
            icon="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"
            label="장소"
          >
            {event.location}
            {event.locationNote && (
              <span className="block text-grey-7 font-normal">{event.locationNote}</span>
            )}
          </InfoRow>
        )}
        {event.targetAudience && (
          <InfoRow
            icon="M17 20h5v-1.5a4 4 0 0 0-3-3.87M9 20H4v-1.5a4 4 0 0 1 3-3.87m5-1.13a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7Z"
            label="대상"
          >
            {event.targetAudience}
          </InfoRow>
        )}
        {event.fee && (
          <InfoRow
            icon="M12.59 2.59A2 2 0 0 0 11.17 2H4a2 2 0 0 0-2 2v7.17a2 2 0 0 0 .59 1.41l8.83 8.83a2 2 0 0 0 2.82 0l7.18-7.18a2 2 0 0 0 0-2.82L12.59 2.59ZM7 7h.01"
            label="참가비"
          >
            {event.fee}
          </InfoRow>
        )}
      </dl>

      {event.canRegister && typeof event.capacity === "number" && (
        <div className="mx-5 mt-3 border border-bluegrey-2 rounded-xl px-4 py-3.5">
          <div className="flex items-center justify-between text-body-5">
            <span className="font-semibold text-grey-9">신청 현황</span>
            <span className="text-grey-7">
              {event.registeredCount ?? 0} / {event.capacity}명
            </span>
          </div>
          <div className="mt-2 h-2 rounded-full bg-bluegrey-1 overflow-hidden">
            <div
              className="h-full rounded-full bg-primary"
              style={{
                width: `${Math.min(100, ((event.registeredCount ?? 0) / event.capacity) * 100)}%`,
              }}
            />
          </div>
        </div>
      )}

      {event.description && (
        <div className="mx-5 mt-5">
          <h3 className="text-body-3 font-bold text-grey-11 mb-2">소개</h3>
          <p className="text-body-5 text-grey-7 leading-relaxed whitespace-pre-line">
            {event.description}
          </p>
        </div>
      )}

      {showCta && (
        <div
          className="fixed left-0 right-0 z-40 bg-white border-t border-bluegrey-3 px-5 py-3 flex items-center gap-2"
          style={{ bottom: "var(--bottom-nav-h)" }}
        >
          <button
            type="button"
            onClick={() => setLiked((v) => !v)}
            aria-pressed={liked}
            aria-label="관심 일정으로 저장"
            className="w-12 h-12 shrink-0 rounded-full border border-bluegrey-3 flex items-center justify-center"
          >
            <Icon
              d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 1 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78Z"
              size={20}
              className={liked ? "text-red-400" : "text-grey-5"}
              fill={liked ? "currentColor" : "none"}
            />
          </button>
          <button
            type="button"
            onClick={handleCtaClick}
            disabled={disabled}
            className={`flex-1 h-12 rounded-full text-btn-normal font-semibold transition-colors ${tone}`}
          >
            {label}
          </button>
        </div>
      )}

      {showLoginModal && (
        <LoginRequiredModal
          message="일정 신청은 로그인 후 이용하실 수 있습니다."
          onCancel={() => setShowLoginModal(false)}
        />
      )}
    </div>
  );
}

function Stepper({ value, onChange }) {
  return (
    <div className="flex items-center gap-4">
      <button
        type="button"
        onClick={() => onChange(Math.max(1, value - 1))}
        aria-label="인원 줄이기"
        className="w-9 h-9 rounded-full border border-bluegrey-3 flex items-center justify-center text-grey-7"
      >
        <Icon d="M5 12h14" size={16} />
      </button>
      <span className="text-body-3 font-bold text-grey-11 w-8 text-center">{value}명</span>
      <button
        type="button"
        onClick={() => onChange(value + 1)}
        aria-label="인원 늘리기"
        className="w-9 h-9 rounded-full border border-bluegrey-3 flex items-center justify-center text-grey-7"
      >
        <Icon d="M12 5v14M5 12h14" size={16} />
      </button>
    </div>
  );
}

function RegistrationForm({ event, church, onCancel, onSubmitted }) {
  const pushToast = useToast();
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [count, setCount] = useState(1);
  const [request, setRequest] = useState("");
  const [agreed, setAgreed] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const canSubmit = name.trim() && phone.trim() && agreed && !submitting;

  async function handleSubmit(e) {
    e.preventDefault();
    if (!canSubmit) return;
    setSubmitting(true);
    try {
      await registerForEvent(church.id, event.id);
      onSubmitted({ count });
    } catch (err) {
      const code = err?.response?.data?.code;
      pushToast(
        REGISTER_ERROR_MESSAGES[code] ?? "신청에 실패했습니다. 잠시 후 다시 시도해 주세요.",
        "error",
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="pb-28">
      <MobilePageHeader title="일정 신청" onBack={onCancel} />

      <form onSubmit={handleSubmit} className="px-5 flex flex-col gap-5 mt-2">
        <div className="bg-bluegrey-1 rounded-xl px-4 py-3.5">
          <p className="text-body-3 font-bold text-grey-11">{event.title}</p>
          <p className="text-body-5 text-grey-6 mt-1">
            {formatShortDateWithWeekday(event.date)}{" "}
            {formatTimeRange(event.startTime, event.endTime)}
            {event.location && ` · ${event.location}`}
          </p>
        </div>

        <div>
          <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
            신청자 이름 <span className="text-red-400">*</span>
          </label>
          <input
            type="text"
            required
            value={name}
            onChange={(e) => setName(e.target.value)}
            placeholder="이름을 입력하세요"
            className={inputCls}
          />
        </div>

        <div>
          <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
            연락처 <span className="text-red-400">*</span>
          </label>
          <input
            type="tel"
            required
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="010-0000-0000"
            className={inputCls}
          />
          <p className="mt-1.5 text-caption text-grey-5">일정 안내 문자를 이 번호로 보내드려요.</p>
        </div>

        <div>
          <label className="block text-body-4 font-semibold text-grey-8 mb-2">참석 인원</label>
          <Stepper value={count} onChange={setCount} />
        </div>

        <div>
          <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">요청 사항</label>
          <textarea
            value={request}
            onChange={(e) => setRequest(e.target.value)}
            placeholder="이동 수단 등 알려주실 내용이 있다면 적어주세요."
            rows={3}
            className={`${inputCls} resize-none`}
          />
        </div>

        <label className="flex items-start gap-2.5 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={agreed}
            onChange={(e) => setAgreed(e.target.checked)}
            className="w-4 h-4 mt-0.5 accent-blue-7 shrink-0"
          />
          <span className="text-caption text-grey-6 leading-relaxed">
            개인정보 수집 및 이용에 동의합니다. 수집한 정보는 일정 운영과 안내에만 쓰고 일정 종료 후
            삭제합니다.
          </span>
        </label>

        <div
          className="fixed left-0 right-0 z-40 bg-white border-t border-bluegrey-3 px-5 py-3"
          style={{ bottom: "var(--bottom-nav-h)" }}
        >
          <button
            type="submit"
            disabled={!canSubmit}
            className="w-full h-12 rounded-full text-btn-normal font-semibold bg-primary text-white disabled:bg-bluegrey-2 disabled:text-grey-5 transition-colors"
          >
            {submitting ? "신청 중..." : "신청하기"}
          </button>
        </div>
      </form>
    </div>
  );
}

function RegistrationComplete({ event, count, onBackToCalendar }) {
  const navigate = useNavigate();
  return (
    <div className="px-5 pt-10 pb-10 flex flex-col items-center text-center">
      <div className="w-20 h-20 rounded-full bg-primary flex items-center justify-center">
        <Icon d="M5 13l4 4L19 7" size={34} strokeWidth={2.5} className="text-white" />
      </div>
      <h1 className="text-sub-tit-2 font-bold text-grey-11 mt-5">신청이 완료되었어요</h1>
      <p className="text-body-5 text-grey-6 mt-2 leading-relaxed">
        신청 내용은 마이페이지에서 확인하고
        <br />
        마감 전까지 취소할 수 있어요.
      </p>

      <dl className="w-full mt-8 border border-bluegrey-2 rounded-xl px-4 divide-y divide-bluegrey-1 text-body-5">
        <div className="flex items-center justify-between py-3">
          <dt className="text-grey-6">일정</dt>
          <dd className="font-semibold text-grey-11">{event.title}</dd>
        </div>
        <div className="flex items-center justify-between py-3">
          <dt className="text-grey-6">일시</dt>
          <dd className="font-semibold text-grey-11">
            {formatShortDateWithWeekday(event.date)}{" "}
            {formatTimeRange(event.startTime, event.endTime)}
          </dd>
        </div>
        {event.location && (
          <div className="flex items-center justify-between py-3">
            <dt className="text-grey-6">장소</dt>
            <dd className="font-semibold text-grey-11">{event.location}</dd>
          </div>
        )}
        <div className="flex items-center justify-between py-3">
          <dt className="text-grey-6">인원</dt>
          <dd className="font-semibold text-grey-11">{count}명</dd>
        </div>
      </dl>

      <button
        type="button"
        onClick={() => navigate("/mypage")}
        className="w-full h-12 mt-8 rounded-full bg-primary text-white text-btn-normal font-semibold"
      >
        내 신청 내역 보기
      </button>
      <button
        type="button"
        onClick={onBackToCalendar}
        className="mt-3 text-body-5 text-grey-6 font-medium"
      >
        캘린더로 돌아가기
      </button>
    </div>
  );
}

export default function MobileEventDetail({ event, onRegistered }) {
  const navigate = useNavigate();
  const { church } = useChurch();
  const [step, setStep] = useState("detail");
  const [submittedCount, setSubmittedCount] = useState(1);

  if (!event) {
    return (
      <div className="px-5 py-16 text-center">
        <p className="text-body-4 text-grey-6 mb-4">일정을 찾을 수 없습니다.</p>
        <button
          type="button"
          onClick={() => navigate("/교회행사")}
          className="text-body-5 text-primary font-semibold"
        >
          캘린더로 돌아가기
        </button>
      </div>
    );
  }

  if (step === "form") {
    return (
      <RegistrationForm
        event={event}
        church={church}
        onCancel={() => setStep("detail")}
        onSubmitted={({ count }) => {
          setSubmittedCount(count);
          onRegistered?.();
          setStep("complete");
        }}
      />
    );
  }

  if (step === "complete") {
    return (
      <RegistrationComplete
        event={event}
        count={submittedCount}
        onBackToCalendar={() => navigate("/교회행사")}
      />
    );
  }

  return <DetailView event={event} onGoToForm={() => setStep("form")} />;
}
