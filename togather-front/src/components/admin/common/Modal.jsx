import { useEffect } from "react";
import IcoClose from "@/assets/mob-icon/Icon_Default_Button.svg";

/**
 * 관리자 팝업 공통 셸. 데스크톱은 가운데 정렬된 카드, 모바일은 전체화면 페이지로
 * 뜬다(좁은 화면에 작은 팝업을 띄우면 입력/목록이 너무 좁아서) — 헤더/바닥글 마크업은
 * 모바일/데스크톱이 분기 없이 하나뿐이라 두 화면에서 항상 같은 형태를 유지한다.
 *
 * 레이아웃은 header(고정) / body(스크롤) / footer(고정, 있을 때만)의 세로 flex라,
 * footer 버튼(저장/취소 등)은 본문 길이와 무관하게 항상 팝업 전체 높이의 맨 아래에
 * 붙는다 — 본문이 짧아도 버튼이 콘텐츠 바로 아래로 따라 올라붙지 않는다.
 */
export default function Modal({ title, onClose, children, footer, zIndex = 100 }) {
  useEffect(() => {
    function onKeyDown(e) {
      if (e.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)", zIndex }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[90vh] shadow-2xl flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div
          className="shrink-0 flex items-center gap-2 px-5 md:px-6 pb-4 md:pb-5"
          style={{ paddingTop: "calc(1.25rem + env(safe-area-inset-top))" }}
        >
          <h3 className="flex-1 text-body-3 md:text-sub-tit-5 font-bold text-grey-11">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            aria-label="닫기"
            className="shrink-0 w-8 h-8 flex items-center justify-center rounded-full hover:bg-grey-1 transition-colors"
          >
            <img src={IcoClose} className="w-4 h-4" alt="" />
          </button>
        </div>
        <div className="flex-1 min-h-0 overflow-y-auto flex flex-col px-5 md:px-6 pb-5 md:pb-0">
          {children}
        </div>
        {footer && (
          <div className="shrink-0 flex gap-3 justify-end px-5 md:px-6 py-4">{footer}</div>
        )}
      </div>
    </div>
  );
}
