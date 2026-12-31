import { useState, useEffect } from "react";
import { getJuboCandidates } from "@/services/sermonService";
import { useToast } from "@/contexts/ToastContext";
import BubbleLoader from "@/components/common/BubbleLoader";
import Modal from "@/components/admin/common/Modal";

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
    <Modal title="주보 선택" onClose={onClose} zIndex={60}>
      <p className="text-body-5 text-grey-5 mb-3 shrink-0">
        "{worshipType}" 예배 순서가 포함된 주보만, 날짜가 가까운 순으로 보여줍니다.
      </p>
      {candidates === null ? (
        <div className="flex-1 flex items-center justify-center">
          <BubbleLoader size="sm" />
        </div>
      ) : candidates.length === 0 ? (
        <div className="flex-1 flex items-center justify-center">
          <p className="text-body-5 text-grey-5 text-center">일치하는 주보가 없습니다.</p>
        </div>
      ) : (
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col gap-2">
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
    </Modal>
  );
}
