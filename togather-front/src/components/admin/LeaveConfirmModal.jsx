/** 저장하지 않은 변경사항이 있는 채로 화면을 떠나려 할 때 보여주는 확인 모달(관리자 전용
 * 디자인 — NoticesManage/EventsManage 등의 삭제 확인 모달과 같은 톤). */
export default function LeaveConfirmModal({ onStay, onLeave }) {
  return (
    <div
      className="fixed inset-0 z-[300] flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
    >
      <div className="bg-white rounded-2xl p-8 w-[90vw] max-w-[var(--size-420)] shadow-2xl text-center">
        <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
          <svg width="24" height="24" fill="none" stroke="#ef4444" strokeWidth="2" viewBox="0 0 24 24">
            <circle cx="12" cy="12" r="10" />
            <line x1="12" y1="8" x2="12" y2="12" />
            <line x1="12" y1="16" x2="12.01" y2="16" />
          </svg>
        </div>
        <h3 className="text-sub-tit-5 md:text-sub-tit-4 font-bold text-grey-11 mb-2">
          저장하지 않은 변경사항이 있습니다
        </h3>
        <p className="text-body-5 md:text-body-4 text-grey-6 mb-6">
          지금 나가면 변경한 내용이 저장되지 않습니다. 계속 나가시겠습니까?
        </p>
        <div className="flex gap-3">
          <button
            onClick={onStay}
            className="flex-1 px-6 py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
          >
            계속 편집하기
          </button>
          <button
            onClick={onLeave}
            className="flex-1 px-6 py-2.5 rounded-xl bg-red-500 text-white text-body-5 md:text-body-4 font-semibold hover:bg-red-600 transition-colors"
          >
            저장 안 하고 나가기
          </button>
        </div>
      </div>
    </div>
  );
}
