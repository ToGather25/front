import { useState } from "react";
import PreviewModal from "./PreviewModal";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

/**
 * 교회소개 섹션 편집 화면 공통 레이아웃 — 좌측에 편집 폼을 두고, "미리보기" 버튼을 누르면
 * 웹사이트 폭/모바일 폭 미리보기를 팝업으로 띄운다(PreviewModal).
 *
 * isDirty를 넘기면(각 편집 화면이 useFormDirty로 계산) 저장하지 않은 변경사항이 있는 채로
 * 떠나려 할 때 경고 모달을 띄운다 — 넘기지 않으면(기존 호출부) 아무 동작도 하지 않는다.
 */
export default function SectionEditorLayout({
  title,
  description,
  actions,
  overrides,
  preview,
  children,
  isDirty = false,
}) {
  const [previewOpen, setPreviewOpen] = useState(false);
  const leaveGuardModal = useLeaveGuard(isDirty);

  return (
    <div className="pb-20">
      {leaveGuardModal}
      <div className="mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">{title}</h1>
        {description && <p className="text-body-6 md:text-body-4 text-grey-5 mt-1">{description}</p>}
      </div>

      <div className="flex flex-col gap-5">{children}</div>

      {/* 액션 바 — 콘텐츠에 섞이지 않도록 화면 하단에 폭 전체를 차지하는 띠로 고정 */}
      <div className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-sm)] px-4 md:px-8 py-3 flex items-center justify-end gap-2 flex-wrap">
        <button
          onClick={() => setPreviewOpen(true)}
          className="shrink-0 whitespace-nowrap px-3 md:px-4 py-2 md:py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 font-semibold text-grey-7 hover:border-primary hover:text-primary transition-colors"
        >
          미리보기
        </button>
        {actions}
      </div>

      {previewOpen && (
        <PreviewModal overrides={overrides} preview={preview} onClose={() => setPreviewOpen(false)} />
      )}
    </div>
  );
}
