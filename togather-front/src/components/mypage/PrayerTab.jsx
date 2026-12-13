import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { addMyPrayer } from "@/services/myPageService";
import { useToast } from "@/contexts/ToastContext";
import { formatDotDate } from "@/utils/date";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import {
  StatusBadge,
  InputField,
  Pagination,
  MobileBottomSheet,
  ReadonlyField,
  IconBack,
  CollapsibleContent,
} from "./shared";
import IcoReply from "@/assets/mob-icon/corner-down-right.svg";

const PRAYER_PAGE_SIZE = 4;
const PRAYER_TYPES = ["기도", "상담"];
// 답변은 한 줄로 접어두므로 짧은 기준을 쓴다(문의 내역 AnswerPreview와 동일한 값).
const REPLY_PREVIEW_THRESHOLD = 24;

/** 기도/상담 답변 — 한 줄로 접어두고, 한 줄을 넘는 답변만 화살표를 보여준다. 문의
 * 내역의 AnswerPreview와 동일한 상호작용(짧은 답변은 장식 아이콘이 되지 않음). */
function ReplyPreview({ reply }) {
  const [expanded, setExpanded] = useState(false);
  if (!reply) return null;
  const isLong = reply.text.length > REPLY_PREVIEW_THRESHOLD;
  return (
    <div className="mt-2.5">
      <div className="flex items-center gap-1.5">
        <img src={IcoReply} className="w-4 h-4 shrink-0" alt="" />
        <span className="text-body-6 font-semibold text-grey-8">{reply.author}</span>
      </div>
      <div className="relative">
        <p
          className={`text-body-6 text-grey-6 mt-1 ${isLong ? "pr-6" : ""} ${expanded ? "" : "line-clamp-1"}`}
        >
          {reply.text}
        </p>
        {isLong && (
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              setExpanded((v) => !v);
            }}
            aria-label={expanded ? "접기" : "더보기"}
            className="absolute top-1 right-0 text-grey-4 hover:text-primary transition-colors"
          >
            <svg
              className={`w-4 h-4 transition-transform ${expanded ? "rotate-90" : ""}`}
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
            </svg>
          </button>
        )}
      </div>
    </div>
  );
}

export default function PrayerTab({ profile, prayers, setPrayers, loading, loadError, onRetry }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const [prayerForm, setPrayerForm] = useState({ type: "기도", title: "", content: "" });
  const [prayerFilter, setPrayerFilter] = useState("전체");
  const [prayerPage, setPrayerPage] = useState(1);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [prayerWriteMode, setPrayerWriteMode] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState("");
  // 문의 내역과 동일하게, 카드를 누르면 제목·내용 전체를 바텀시트로 보여준다(조회 전용).
  const [detailItem, setDetailItem] = useState(null);

  async function handleAddPrayer() {
    if (!prayerForm.title) {
      pushToast("제목을 입력해 주세요", "warning");
      return;
    }
    if (!prayerForm.content) {
      pushToast("내용을 입력해 주세요", "warning");
      return;
    }
    setSubmitting(true);
    setAddError("");
    try {
      const created = await addMyPrayer(church.id, prayerForm);
      setPrayers((prev) => [created, ...prev]);
      setPrayerForm({ type: "기도", title: "", content: "" });
      setPrayerPage(1);
      setMobileModalOpen(false);
      setPrayerWriteMode(false);
    } catch {
      setAddError("기도/상담 신청에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  function handlePrayerFilter(f) {
    setPrayerFilter(f);
    setPrayerPage(1);
  }

  const filteredPrayers =
    prayerFilter === "전체" ? prayers : prayers.filter((p) => p.type === prayerFilter);
  const pagedPrayers = filteredPrayers.slice(
    (prayerPage - 1) * PRAYER_PAGE_SIZE,
    prayerPage * PRAYER_PAGE_SIZE,
  );

  return (
    <>
      {/* ── Mobile ── */}
      <div className="md:hidden">
        <div className="flex items-center justify-between mb-3.5">
          <h2 className="text-body-3 font-bold text-grey-11">기도 / 상담 내역</h2>
          <button
            type="button"
            onClick={() => setMobileModalOpen(true)}
            className="bg-primary text-white text-body-5 font-semibold rounded-full px-4 py-2"
          >
            신청하기
          </button>
        </div>
        <div className="flex gap-2 mb-4">
          {["전체", ...PRAYER_TYPES].map((f) => (
            <button
              key={f}
              onClick={() => handlePrayerFilter(f)}
              className={`text-body-6 rounded-full px-3.5 py-1.5 transition-colors ${
                prayerFilter === f
                  ? "bg-primary text-white"
                  : "border border-grey-3 text-grey-8 bg-white"
              }`}
            >
              {f}
            </button>
          ))}
        </div>

        {loading ? (
          <div className="flex justify-center py-12">
            <BubbleLoader size="sm" />
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 py-12">
            <p className="text-body-5 text-grey-7">기도/상담 내역을 불러오지 못했습니다.</p>
            <button onClick={onRetry} className="text-body-5 text-primary underline">
              다시 시도
            </button>
          </div>
        ) : filteredPrayers.length === 0 ? (
          <EmptyState message="등록된 기도/상담 내역이 없습니다." className="min-h-40" />
        ) : (
          <>
            <div className="space-y-2.5">
              {pagedPrayers.map((item) => {
                const reply = item.reply;
                return (
                  <div
                    key={item.id}
                    onClick={() => setDetailItem(item)}
                    role="button"
                    tabIndex={0}
                    onKeyDown={(e) => e.key === "Enter" && setDetailItem(item)}
                    className="bg-white rounded-xl p-4 shadow-[var(--shadow-card-xs)] cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2 min-w-0">
                        <span
                          className={`shrink-0 text-body-6 rounded-md px-2 py-0.5 font-semibold ${
                            item.type === "기도"
                              ? "bg-primary/10 text-primary"
                              : "bg-orange/20 text-orange"
                          }`}
                        >
                          {item.type}
                        </span>
                        <p className="text-body-4 font-semibold text-grey-11 truncate">
                          {item.title ?? item.content}
                        </p>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>
                    <p
                      className={`text-body-6 text-grey-5 mt-1 ${reply ? "pb-2 border-b border-bluegrey-3" : ""}`}
                    >
                      {formatDotDate(item.createdAt?.slice(0, 10))}
                    </p>
                    <ReplyPreview reply={reply} />
                  </div>
                );
              })}
            </div>
            <Pagination
              total={filteredPrayers.length}
              perPage={PRAYER_PAGE_SIZE}
              current={prayerPage}
              onChange={setPrayerPage}
            />
          </>
        )}

        {mobileModalOpen && (
          <MobileBottomSheet title="기도 / 상담 신청하기" onClose={() => setMobileModalOpen(false)}>
            <PrayerForm
              form={prayerForm}
              setForm={setPrayerForm}
              addError={addError}
              submitting={submitting}
              onSubmit={handleAddPrayer}
              submitLabel="신청하기"
              submitClassName="w-full bg-primary text-white rounded-xl py-3.5 text-body-4 font-bold mt-6 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            />
          </MobileBottomSheet>
        )}

        {detailItem && (
          <MobileBottomSheet
            title={detailItem.title ?? detailItem.type}
            onClose={() => setDetailItem(null)}
          >
            <p className="text-body-4 text-grey-9 whitespace-pre-wrap leading-relaxed">
              {detailItem.content}
            </p>
          </MobileBottomSheet>
        )}
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:flex bg-white border border-grey-3 rounded-2xl p-8 flex-col min-h-[var(--size-840)]">
        {!prayerWriteMode ? (
          <>
            <div className="flex items-center justify-between mb-5 shrink-0">
              <h2 className="text-sub-tit-4 font-bold text-grey-11">기도 / 상담 내역</h2>
              <button
                onClick={() => {
                  setPrayerWriteMode(true);
                  setPrayerForm({ type: "기도", title: "", content: "" });
                  setAddError("");
                }}
                className="bg-primary text-white text-body-5 rounded-full px-5 py-2 hover:bg-blue-8 transition-colors"
              >
                신청하기
              </button>
            </div>
            <div className="flex gap-2 mb-5 shrink-0">
              {["전체", ...PRAYER_TYPES].map((f) => (
                <button
                  key={f}
                  onClick={() => handlePrayerFilter(f)}
                  className={`text-body-5 rounded-full px-4 py-1.5 transition-colors ${
                    prayerFilter === f
                      ? "bg-primary text-white"
                      : "border border-grey-3 text-grey-8 bg-white hover:bg-grey-1"
                  }`}
                >
                  {f}
                </button>
              ))}
            </div>

            {loading ? (
              <div className="flex-1 flex items-center justify-center">
                <BubbleLoader size="sm" />
              </div>
            ) : loadError ? (
              <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
                <p className="text-body-4 text-grey-7">기도/상담 내역을 불러오지 못했습니다.</p>
                <button onClick={onRetry} className="text-body-4 text-primary underline">
                  다시 시도
                </button>
              </div>
            ) : prayers.length === 0 ? (
              <div className="flex-1 flex items-center justify-center">
                <EmptyState message="등록된 기도/상담 내역이 없습니다." className="border-none" />
              </div>
            ) : (
              <>
                <div className="flex-1 space-y-3">
                  {pagedPrayers.map((item) => {
                    const reply = item.reply;
                    return (
                      <div key={item.id} className="border border-grey-3 rounded-xl p-5">
                        <div className="flex items-center justify-between gap-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <span
                              className={`shrink-0 text-body-6 rounded-lg px-2.5 py-0.5 font-bold ${
                                item.type === "기도"
                                  ? "bg-primary/10 text-primary"
                                  : "bg-orange/20 text-orange"
                              }`}
                            >
                              {item.type}
                            </span>
                            <p className="text-body-4 font-semibold text-grey-11">
                              {item.title ?? item.content}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span className="text-body-5 text-grey-6">
                              {formatDotDate(item.createdAt?.slice(0, 10))}
                            </span>
                            <StatusBadge status={item.status} />
                          </div>
                        </div>
                        {item.title && (
                          <CollapsibleContent
                            content={item.content}
                            className="text-body-5 text-grey-7 mt-2"
                          />
                        )}
                        {reply && (
                          <div className="mt-3 pt-3 border-t border-grey-2">
                            <div className="flex items-center gap-2">
                              <img src={IcoReply} className="w-4 h-4 shrink-0" alt="" />
                              <span className="text-body-5 font-semibold text-grey-8">
                                {reply.author}
                              </span>
                            </div>
                            <p className="text-body-5 text-grey-6 mt-1.5">{reply.text}</p>
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
                <div className="shrink-0">
                  <Pagination
                    total={filteredPrayers.length}
                    perPage={PRAYER_PAGE_SIZE}
                    current={prayerPage}
                    onChange={setPrayerPage}
                  />
                </div>
              </>
            )}
          </>
        ) : (
          <>
            <div className="flex items-center gap-2 mb-6 shrink-0">
              <button
                onClick={() => setPrayerWriteMode(false)}
                className="text-grey-6 hover:text-grey-9 transition-colors"
              >
                <IconBack />
              </button>
              <h2 className="text-sub-tit-4 font-bold text-grey-11">기도 / 상담 신청하기</h2>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4 shrink-0">
              <ReadonlyField label="이름" value={profile?.name ?? "-"} />
              <ReadonlyField label="연락처" value={profile?.phone ?? "-"} />
            </div>
            <PrayerForm
              form={prayerForm}
              setForm={setPrayerForm}
              addError={addError}
              submitting={submitting}
              onSubmit={handleAddPrayer}
              onCancel={() => setPrayerWriteMode(false)}
            />
          </>
        )}
      </div>
    </>
  );
}

/** 기도/상담 신청 폼 — 모바일 시트/데스크톱 팝업이 함께 쓴다. submitLabel/submitClassName을
 * 주면 전체 폭 단일 버튼(모바일), 아니면 취소+신청 버튼 쌍(데스크톱)을 보여준다. */
function PrayerForm({
  form,
  setForm,
  addError,
  submitting,
  onSubmit,
  onCancel,
  submitLabel,
  submitClassName,
}) {
  return (
    <>
      <div className="space-y-4">
        <div>
          <label className="block text-body-5 text-grey-7 mb-1">유형</label>
          <div className="flex gap-2">
            {PRAYER_TYPES.map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => setForm((f) => ({ ...f, type: t }))}
                className={`text-body-4 rounded-full px-5 py-2 transition-colors ${
                  form.type === t
                    ? "bg-primary text-white"
                    : "bg-bluegrey-2 text-bluegrey-7 hover:bg-bluegrey-3"
                }`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
        <InputField
          label="제목"
          value={form.title}
          onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
          placeholder={
            form.type === "기도" ? "기도 제목을 입력해 주세요." : "상담 제목을 입력해 주세요."
          }
        />
        <div>
          <label className="block text-body-5 text-grey-7 mb-1">내용</label>
          <textarea
            value={form.content}
            onChange={(e) => setForm((f) => ({ ...f, content: e.target.value }))}
            placeholder={
              form.type === "기도" ? "기도 내용을 작성해주세요." : "상담 내용을 작성해주세요."
            }
            rows={10}
            className="w-full border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors resize-none"
          />
        </div>
      </div>
      {addError && <p className="text-body-5 text-red-500 mt-3">{addError}</p>}
      {submitLabel ? (
        <button onClick={onSubmit} disabled={submitting} className={submitClassName}>
          {submitting ? "신청 중..." : submitLabel}
        </button>
      ) : (
        <div className="flex justify-end gap-3 mt-4">
          <button
            onClick={onCancel}
            className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 transition-colors"
          >
            취소
          </button>
          <button
            onClick={onSubmit}
            disabled={submitting}
            className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? "신청 중..." : "신청"}
          </button>
        </div>
      )}
    </>
  );
}
