import { useState, useEffect } from "react";
import { getJuboCandidates } from "@/services/sermonService";
import { useToast } from "@/contexts/ToastContext";
import BubbleLoader from "@/components/common/BubbleLoader";
import ModalBackButton from "@/components/admin/common/ModalBackButton";

/** "주보 선택" 팝업 — 같은 예배 종류의 발행 주보만, 설교 날짜와 가까운 순으로 보여준다.
 * 클릭하면 바로 onSelect(candidate)를 불러 고른 걸 알리고 닫힌다(연결 자체는 호출부 책임
 * — 수정 중인 설교면 즉시 PUT, 새로 만드는 중이면 폼 상태에만 잠깐 담아뒀다가 등록 시 연결). */
export default function JuboLinkModal({ churchId, worshipType, nearDate, onSelect, onClose }) {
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
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl p-6 md:w-[90vw] md:max-w-[var(--size-450)] md:max-h-[70vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-1 mb-4">
          <ModalBackButton onClick={onClose} />
          <h3 className="flex-1 text-sub-tit-5 font-bold text-grey-11 text-center md:text-left">
            주보 선택
          </h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="hidden md:inline text-grey-5 hover:text-grey-9 text-xl leading-none"
          >
            ✕
          </button>
        </div>
        <p className="text-body-5 text-grey-5 mb-3">
          "{worshipType}" 예배 순서가 포함된 주보만, 날짜가 가까운 순으로 보여줍니다.
        </p>
        {candidates === null ? (
          <div className="flex justify-center py-8">
            <BubbleLoader size="sm" />
          </div>
        ) : candidates.length === 0 ? (
          <p className="text-body-5 text-grey-5 py-4">일치하는 주보가 없습니다.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {candidates.map((c) => (
              <button
                key={c.id}
                type="button"
                onClick={() => onSelect(c)}
                className="flex items-center justify-between px-4 py-3 rounded-xl border border-grey-2 hover:border-primary text-left transition-colors"
              >
                <span className="text-body-4 font-semibold text-grey-10">{c.issueNo}</span>
                <span className="text-body-5 text-grey-6">{c.juboDate}</span>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
