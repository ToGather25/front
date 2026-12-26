import { useState, useEffect } from "react";
import { getJuboCandidates } from "@/services/sermonService";
import { useToast } from "@/contexts/ToastContext";
import BubbleLoader from "@/components/common/BubbleLoader";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import IcoClose from "@/assets/web-icon/popup-close.svg";

/** "주보 선택" 팝업 — 같은 예배 종류의 발행 주보만, 설교 날짜와 가까운 순으로 보여준다.
 * 클릭하면 바로 onSelect(candidate)를 불러 고른 걸 알리고 닫힌다(연결 자체는 호출부 책임
 * — 수정 중인 설교면 즉시 PUT, 새로 만드는 중이면 폼 상태에만 잠깐 담아뒀다가 등록 시 연결). */
export default function JuboLinkModal({
  churchId,
  worshipType,
  nearDate,
  onSelect,
  onClose,
}) {
  const pushToast = useToast();
  const [candidates, setCandidates] = useState(null);

  useEffect(() => {
    let cancelled = false;
    getJuboCandidates(churchId, { worshipType, nearDate })
      .then((list) => {
        if (!cancelled) setCandidates(list);
      })
      .catch(() => {
        if (cancelled) return;
        setCandidates([]);
        pushToast("주보 목록을 불러오지 못했습니다.", "error");
      });
    return () => {
      cancelled = true;
    };
  }, [churchId, worshipType, nearDate, pushToast]);

  return (
    <div
      className="fixed inset-0 z-[60] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-6 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] overflow-y-auto shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <MobilePageHeader
          title="주보 선택"
          onBack={onClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <div className="hidden md:flex items-center gap-1 mb-4">
          <h3 className="flex-1 text-sub-tit-5 font-bold text-grey-11">
            주보 선택
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="w-7 h-7 flex items-center justify-center rounded-lg transition-colors"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>
        <div className="px-5 pb-5 md:p-0 flex-1 flex flex-col min-h-0">
          <p className="text-body-5 text-grey-5 mb-3">
            "{worshipType}" 예배 순서가 포함된 주보만, 날짜가 가까운 순으로
            보여줍니다.
          </p>
          {candidates === null ? (
            <div className="flex-1 flex items-center justify-center">
              <BubbleLoader size="sm" />
            </div>
          ) : candidates.length === 0 ? (
            <div className="flex-1 flex items-center justify-center">
              <p className="text-body-5 text-grey-5 text-center">
                일치하는 주보가 없습니다.
              </p>
            </div>
          ) : (
            <div className="flex flex-col gap-2 overflow-y-auto">
              {candidates.map((c) => (
                <button
                  key={c.id}
                  type="button"
                  onClick={() => onSelect(c)}
                  className="flex items-center justify-between px-4 py-3 rounded-xl border border-grey-2 hover:border-primary text-left transition-colors"
                >
                  <span className="text-body-4 font-semibold text-grey-10">
                    {c.issueNo}
                  </span>
                  <span className="text-body-5 text-grey-6">{c.juboDate}</span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
