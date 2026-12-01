import { useState } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { addMyPrayer } from "@/services/myPageService";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { Pagination, ModalOverlay } from "./shared";

const PRAYER_PAGE_SIZE = 4;
const PRAYER_TYPES = ["기도", "상담"];

export default function PrayerTab({ prayers, setPrayers, loading, loadError, onRetry }) {
  const { church } = useChurch();
  const [prayerForm, setPrayerForm] = useState({ type: "기도", content: "" });
  const [prayerFilter, setPrayerFilter] = useState("전체");
  const [prayerPage, setPrayerPage] = useState(1);
  const [modal, setModal] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [addError, setAddError] = useState("");

  async function handleAddPrayer() {
    if (!prayerForm.content) return;
    setSubmitting(true);
    setAddError("");
    try {
      const created = await addMyPrayer(church.id, prayerForm);
      setPrayers((prev) => [created, ...prev]);
      setPrayerForm({ type: "기도", content: "" });
      setPrayerPage(1);
      setModal(null);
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
          <p className="text-body-5 text-grey-7 text-center py-12">기도/상담 내역을 불러오지 못했습니다.</p>
        ) : filteredPrayers.length === 0 ? (
          <EmptyState message="등록된 기도/상담 내역이 없습니다." className="min-h-40" />
        ) : (
          <>
            <div className="space-y-2.5">
              {pagedPrayers.map((item) => {
                const reply = item.reply;
                return (
                  <div key={item.id} className="bg-white rounded-xl p-4 shadow-[0_0_8px_rgba(0,0,0,0.08)]">
                    <div className="flex items-center gap-2">
                      <span
                        className={`shrink-0 text-body-6 rounded-md px-2 py-0.5 font-bold ${
                          item.type === "기도" ? "bg-primary/10 text-primary" : "bg-orange/20 text-orange"
                        }`}
                      >
                        {item.type}
                      </span>
                      <p className="text-body-4 font-bold text-grey-11 truncate">
                        {item.title ?? item.content}
                      </p>
                    </div>
                    {item.title && <p className="text-body-6 text-grey-7 mt-1.5">{item.content}</p>}
                    {reply && (
                      <div className="mt-2.5 pt-2.5 border-t border-grey-2">
                        <div className="flex items-start gap-1.5">
                          <span className="text-primary font-bold shrink-0 text-body-6">↳</span>
                          <p className="text-body-6 text-grey-6">
                            <span className="font-semibold text-grey-8">{reply.author}</span> — {reply.text}
                          </p>
                        </div>
                      </div>
                    )}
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

        <button
          type="button"
          onClick={() => setModal("add-prayer")}
          aria-label="기도/상담 신청하기"
          className="fixed bottom-24 right-5 w-14 h-14 rounded-full bg-primary text-white shadow-xl flex items-center justify-center z-40"
        >
          <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:flex bg-white border border-grey-3 rounded-2xl p-8 flex-col min-h-[840px]">
      <div className="flex items-center justify-between mb-5 shrink-0">
        <h2 className="text-sub-tit-4 font-bold text-grey-11">기도 / 상담 내역</h2>
        <button
          onClick={() => setModal("add-prayer")}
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
          <p className="text-body-4 text-grey-7">
            기도/상담 내역을 불러오지 못했습니다.
          </p>
        </div>
      ) : prayers.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-body-4 text-grey-5">등록된 기도/상담 내역이 없습니다.</p>
        </div>
      ) : (
        <>
          <div className="flex-1 space-y-3">
            {pagedPrayers.map((item) => {
              const reply = item.reply;
              return (
                <div
                  key={item.id}
                  className={`border border-grey-3 rounded-xl p-5 ${
                    item.status === "답변 완료" ? "bg-grey-1" : ""
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <span
                      className={`shrink-0 text-body-6 rounded-lg px-2.5 py-0.5 font-bold ${
                        item.type === "기도" ? "bg-primary/10 text-primary" : "bg-orange/20 text-orange"
                      }`}
                    >
                      {item.type}
                    </span>
                    <p className="text-body-4 font-bold text-grey-11">{item.title ?? item.content}</p>
                  </div>
                  {item.title && <p className="text-body-5 text-grey-7 mt-2">{item.content}</p>}
                  {reply && (
                    <div className="mt-3 pt-3 border-t border-grey-2">
                      <div className="flex items-start gap-2 pl-1">
                        <span className="text-primary font-bold shrink-0">|</span>
                        <p className="text-body-5 text-grey-6">
                          <span className="font-semibold text-grey-8">{reply.author}</span> —{" "}
                          {reply.text}
                        </p>
                      </div>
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
      </div>

      {modal === "add-prayer" && (
        <ModalOverlay onClose={() => setModal(null)}>
          <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-6">기도 / 상담 신청하기</h3>
          <div className="space-y-4">
            <div>
              <label className="block text-body-5 text-grey-7 mb-1">유형</label>
              <div className="flex gap-2">
                {PRAYER_TYPES.map((t) => (
                  <button
                    key={t}
                    type="button"
                    onClick={() => setPrayerForm((f) => ({ ...f, type: t }))}
                    className={`text-body-4 rounded-full px-5 py-2 transition-colors ${
                      prayerForm.type === t
                        ? "bg-primary text-white"
                        : "bg-bluegrey-2 text-bluegrey-7 hover:bg-bluegrey-3"
                    }`}
                  >
                    {t}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="block text-body-5 text-grey-7 mb-1">내용</label>
              <textarea
                value={prayerForm.content}
                onChange={(e) => setPrayerForm((f) => ({ ...f, content: e.target.value }))}
                placeholder={
                  prayerForm.type === "기도"
                    ? "기도 제목을 작성해주세요."
                    : "상담 내용을 작성해주세요."
                }
                rows={10}
                className="w-full border border-grey-4 rounded-lg px-4 py-3 text-body-4 text-grey-10 bg-white outline-none focus:border-primary transition-colors resize-none"
              />
            </div>
          </div>
          {addError && <p className="text-body-5 text-red-500 mt-3">{addError}</p>}
          <div className="flex justify-end gap-3 mt-4">
            <button
              onClick={() => setModal(null)}
              className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 transition-colors"
            >
              취소
            </button>
            <button
              onClick={handleAddPrayer}
              disabled={submitting}
              className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {submitting ? "신청 중..." : "신청"}
            </button>
          </div>
        </ModalOverlay>
      )}
    </>
  );
}
