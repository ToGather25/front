import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { addMyInquiry } from "@/services/myPageService";
import { useToast } from "@/contexts/ToastContext";
import { formatDotDate } from "@/utils/date";
import IcoReply from "@/assets/mob-icon/corner-down-right.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { StatusBadge, Pagination, InputField, ReadonlyField, MobileBottomSheet, IconBack, FabButton } from "./shared";

const PAGE_SIZE = 5;

// 2줄(대략 60자)을 넘어가는 문의 내용만 접어두고 펼침 화살표를 보여준다 — 실제 줄바꿈
// 여부까지 재지 않는 대략치라, 짧은 글은 화살표 자체를 안 보여준다.
const CONTENT_PREVIEW_THRESHOLD = 60;
// 답변은 한 줄로 접어두므로 내용보다 훨씬 짧은 기준을 쓴다.
const ANSWER_PREVIEW_THRESHOLD = 24;

/** 문의 내용 — 한 번 쓰고 나면 다시 볼 방법이 없던 걸 제목 바로 아래에 보여주되, 길면
 * 2줄로 접어두고 화살표를 눌러 펼친다("더보기" 텍스트 대신 아이콘 토글 — 눌러서 펼치면
 * 화살표가 180도 돌아 "접기" 방향을 가리킨다). 화살표는 flex로 텍스트 옆에 늘어놓지
 * 않고 내용 블록의 오른쪽 위 모서리에 고정한다 — 텍스트 쪽에 화살표 너비만큼 오른쪽
 * 여백(pr-6)을 비워둬서 겹치지 않게 한다. */
function InquiryContent({ content, className = "" }) {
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

/** 문의 답변 — 한 줄로 접어두고, 한 줄을 넘는 답변만 화살표를 보여준다(짧은 답변은
 * 눌러도 아무 일도 안 일어나는 장식 아이콘이 되지 않도록). 눌러서 펼치면 화살표가
 * 아래를 가리키게 90도 돈다. */
function AnswerPreview({ answer, author }) {
  const [expanded, setExpanded] = useState(false);
  if (!answer) return null;
  const isLong = answer.length > ANSWER_PREVIEW_THRESHOLD;
  return (
    <div className="mt-2.5">
      <div className="flex items-center gap-1.5">
        <img src={IcoReply} className="w-4 h-4 shrink-0" alt="" />
        <span className="text-body-5 font-semibold text-grey-8">{author ?? "문의 답변"}</span>
      </div>
      <div className="relative">
        <p className={`text-body-5 text-grey-6 mt-2 ${isLong ? "pr-6" : ""} ${expanded ? "" : "line-clamp-1"}`}>
          {answer}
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

export default function InquiryTab({ profile, inquiries, setInquiries, loading, loadError, onRetry }) {
  const { church } = useChurch();
  const pushToast = useToast();
  const [inquiryForm, setInquiryForm] = useState({ title: "", content: "" });
  const [inquiryPage, setInquiryPage] = useState(1);
  const [inquiryWriteMode, setInquiryWriteMode] = useState(false);
  const [mobileModalOpen, setMobileModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState("");
  // 모바일 카드엔 제목만 보여서, 눌렀을 때 제목·내용 전체를 바텀시트로 보여준다 —
  // 수정 API가 없어(백엔드에 PATCH/PUT 없음) 조회 전용이다.
  const [detailItem, setDetailItem] = useState(null);

  async function handleAddInquiry() {
    if (!inquiryForm.title) {
      pushToast("제목을 입력해 주세요", "warning");
      return;
    }
    setSubmitting(true);
    setAddError("");
    try {
      const created = await addMyInquiry(church.id, inquiryForm);
      setInquiries((prev) => [created, ...prev]);
      setInquiryForm({ title: "", content: "" });
      setInquiryWriteMode(false);
      setMobileModalOpen(false);
      setInquiryPage(1);
    } catch {
      setAddError("문의 접수에 실패했습니다. 잠시 후 다시 시도해 주세요.");
    } finally {
      setSubmitting(false);
    }
  }

  const pagedInquiries = inquiries.slice((inquiryPage - 1) * PAGE_SIZE, inquiryPage * PAGE_SIZE);

  return (
    <>
      {/* ── Mobile ── */}
      <div className="md:hidden">
        <h2 className="text-body-3 font-bold text-grey-11 mb-4">문의 내역</h2>

        {loading ? (
          <div className="flex justify-center py-12">
            <BubbleLoader size="sm" />
          </div>
        ) : loadError ? (
          <div className="flex flex-col items-center gap-2 py-12">
            <p className="text-body-5 text-grey-7">문의 내역을 불러오지 못했습니다.</p>
            <button onClick={onRetry} className="text-body-5 text-primary underline">
              다시 시도
            </button>
          </div>
        ) : inquiries.length === 0 ? (
          <EmptyState message="등록된 문의 내역이 없습니다." className="min-h-40" />
        ) : (
          <>
            <div className="space-y-2.5">
              {pagedInquiries.map((item) => (
                <div
                  key={item.id}
                  onClick={() => setDetailItem(item)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => e.key === "Enter" && setDetailItem(item)}
                  className="bg-white rounded-xl p-4 shadow-[0_0_8px_rgba(0,0,0,0.08)] cursor-pointer"
                >
                  <div className="flex items-center justify-between gap-3">
                    <p className="text-body-4 font-semibold text-grey-10 truncate">{item.title}</p>
                    <StatusBadge status={item.status} />
                  </div>
                  <p
                    className={`text-body-6 text-grey-5 ${item.answer ? "pb-2 border-b border-bluegrey-3" : ""}`}
                  >
                    {formatDotDate(item.createdAt?.slice(0, 10))}
                  </p>
                  <AnswerPreview answer={item.answer} author={item.answerAuthor} />
                </div>
              ))}
            </div>
            <Pagination
              total={inquiries.length}
              perPage={PAGE_SIZE}
              current={inquiryPage}
              onChange={setInquiryPage}
            />
          </>
        )}

        <FabButton
          ariaLabel="문의하기"
          onClick={() => {
            setInquiryForm({ title: "", content: "" });
            setAddError("");
            setMobileModalOpen(true);
          }}
        />

        {mobileModalOpen && (
          <MobileBottomSheet title="문의하기" onClose={() => setMobileModalOpen(false)}>
            <div className="space-y-4">
              <InputField
                label="제목"
                value={inquiryForm.title}
                onChange={(e) => setInquiryForm((f) => ({ ...f, title: e.target.value }))}
                placeholder="문의 제목을 입력해 주세요."
              />
              <div>
                <label className="block text-body-5 text-grey-7 mb-1">문의 내용</label>
                <textarea
                  value={inquiryForm.content}
                  onChange={(e) => setInquiryForm((f) => ({ ...f, content: e.target.value }))}
                  placeholder="내용을 입력하세요"
                  rows={5}
                  className="w-full border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors resize-none"
                />
              </div>
            </div>
            {addError && <p className="text-body-5 text-red-500 mt-3">{addError}</p>}
            <button
              onClick={handleAddInquiry}
              disabled={submitting}
              className="w-full bg-primary text-white rounded-xl py-3.5 text-body-4 font-bold mt-6 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "접수 중..." : "확인"}
            </button>
          </MobileBottomSheet>
        )}

        {detailItem && (
          <MobileBottomSheet title={detailItem.title} onClose={() => setDetailItem(null)}>
            <p className="text-body-4 text-grey-9 whitespace-pre-wrap leading-relaxed">
              {detailItem.content}
            </p>
          </MobileBottomSheet>
        )}
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:flex bg-white border border-grey-3 rounded-2xl p-8 flex-col min-h-[600px]">
      {!inquiryWriteMode ? (
        <>
          <div className="flex items-center justify-between mb-6">
            <h2 className="text-sub-tit-4 font-bold text-grey-11">문의</h2>
            <button
              onClick={() => {
                setInquiryWriteMode(true);
                setInquiryForm({ title: "", content: "" });
                setAddError("");
              }}
              className="bg-primary text-white text-body-5 rounded-full px-5 py-2 hover:bg-blue-8 transition-colors"
            >
              문의하기
            </button>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center">
              <BubbleLoader size="sm" />
            </div>
          ) : loadError ? (
            <div className="flex-1 flex flex-col items-center justify-center gap-4 text-center">
              <p className="text-body-4 text-grey-7">문의 내역을 불러오지 못했습니다.</p>
              <button onClick={onRetry} className="text-body-4 text-primary underline">
                다시 시도
              </button>
            </div>
          ) : inquiries.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <EmptyState message="등록된 문의 내역이 없습니다." className="border-none" />
            </div>
          ) : (
            <>
              <div className="space-y-3">
                {pagedInquiries.map((item) => (
                  <div key={item.id} className="border border-grey-3 rounded-xl p-5">
                    <div className="flex items-center justify-between gap-4">
                      <p className="text-body-4 font-semibold text-grey-10">{item.title}</p>
                      <div className="flex items-center gap-2 shrink-0">
                        <span className="text-body-5 text-grey-6">
                          {formatDotDate(item.createdAt?.slice(0, 10))}
                        </span>
                        <StatusBadge status={item.status} />
                      </div>
                    </div>
                    <InquiryContent content={item.content} className="text-body-5 text-grey-7 mt-2" />
                    {item.answer && (
                      <div className="mt-3 pt-3 border-t border-grey-2">
                        <div className="flex items-center gap-2">
                          <img src={IcoReply} className="w-4 h-4 shrink-0" alt="" />
                          <span className="text-body-5 font-semibold text-grey-8">
                            {item.answerAuthor ?? "문의 답변"}
                          </span>
                        </div>
                        <p className="text-body-5 text-grey-6 mt-1.5">{item.answer}</p>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              <div className="flex-1" />
              <Pagination
                total={inquiries.length}
                perPage={PAGE_SIZE}
                current={inquiryPage}
                onChange={setInquiryPage}
              />
            </>
          )}
        </>
      ) : (
        <>
          <div className="flex items-center gap-2 mb-6">
            <button
              onClick={() => setInquiryWriteMode(false)}
              className="text-grey-6 hover:text-grey-9 transition-colors"
            >
              <IconBack />
            </button>
            <h2 className="text-sub-tit-4 font-bold text-grey-11">문의하기</h2>
          </div>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReadonlyField label="이름" value={profile?.name ?? "-"} />
              <ReadonlyField label="연락처" value={profile?.phone ?? "-"} />
            </div>
            <InputField
              label="제목"
              value={inquiryForm.title}
              onChange={(e) => setInquiryForm((f) => ({ ...f, title: e.target.value }))}
              placeholder="문의 제목을 입력해 주세요."
            />
            <div>
              <label className="block text-body-5 text-grey-7 mb-1">문의 내용</label>
              <textarea
                value={inquiryForm.content}
                onChange={(e) => setInquiryForm((f) => ({ ...f, content: e.target.value }))}
                placeholder="자세히 내용을 작성하여 주시면 더 도움이 됩니다."
                rows={5}
                className="w-full border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors resize-none"
              />
            </div>
          </div>
          {addError && <p className="text-body-5 text-red-500 mt-3">{addError}</p>}
          <div className="flex justify-end gap-3 mt-6">
            <button
              onClick={() => setInquiryWriteMode(false)}
              className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleAddInquiry}
              disabled={submitting}
              className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "접수 중..." : "접수"}
            </button>
          </div>
        </>
      )}
      </div>
    </>
  );
}
