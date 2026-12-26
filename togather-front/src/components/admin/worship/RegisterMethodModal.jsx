import MobilePageHeader from "@/components/common/MobilePageHeader";

/** "설교 등록" 진입점 — 주보에서 가져올지, 처음부터 새로 만들지 먼저 고른다. */
export default function RegisterMethodModal({
  onClose,
  onPickImport,
  onPickManual,
}) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <MobilePageHeader
          title="설교 등록"
          onBack={onClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <h3 className="hidden md:block mb-6 text-sub-tit-4 font-bold text-grey-11">
          설교 등록
        </h3>
        <div className="flex flex-col gap-3 px-5 md:px-0">
          <button
            type="button"
            onClick={onPickImport}
            className="text-left px-5 py-4 rounded-xl border border-grey-3 hover:border-primary transition-colors"
          >
            <p className="text-body-4 font-semibold text-grey-10">
              주보에서 가져오기
            </p>
            <p className="text-body-5 text-grey-5 mt-1">
              발행된 주보의 날짜·설교 제목·본문을 그대로 가져와 등록합니다.
            </p>
          </button>
          <button
            type="button"
            onClick={onPickManual}
            className="text-left px-5 py-4 rounded-xl border border-grey-3 hover:border-primary transition-colors"
          >
            <p className="text-body-4 font-semibold text-grey-10">
              새로 만들기
            </p>
            <p className="text-body-5 text-grey-5 mt-1">
              모든 항목을 직접 입력해 등록합니다.
            </p>
          </button>
        </div>
        <button
          onClick={onClose}
          className="mt-6 mx-5 mb-5 md:mx-0 md:mb-0 w-[calc(100%-2.5rem)] md:w-full py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors"
        >
          취소
        </button>
      </div>
    </div>
  );
}
