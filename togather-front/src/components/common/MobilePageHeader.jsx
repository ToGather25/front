import { useMobileDrawer } from "@/contexts/MobileDrawerContext";
import ChevronLeft from "@/assets/mob-icon/chevron-left.svg";
import IcoMenu from "@/assets/mob-icon/menu-01.svg";

export default function MobilePageHeader({
  title,
  onBack,
  showMenuButton = true,
  className = "",
}) {
  const openDrawer = useMobileDrawer();

  return (
    // PWA 홈화면 설치(standalone) 시 viewport-fit=cover라 이 헤더가 화면 맨 위(노치/상태바
    // 영역)에 깔릴 수 있다 — safe-area 패딩을 pt-4.5에 더해 그 아래부터 그려지게 한다.
    // 이 padding-top은 바깥 래퍼에만 둔다 — 안쪽 행(relative)에 같이 두면, 절대 위치
    // 아이콘의 top:50%는 padding까지 포함한 전체 높이 기준으로 계산되는 반면 title은
    // flex로 그 아래 콘텐츠 영역에만 놓여, 서로 다른 기준으로 중간이 어긋나 보였다.
    <div
      className={className}
      style={{ paddingTop: "calc(var(--size-18) + env(safe-area-inset-top))" }}
    >
      <div className="relative flex items-center justify-center px-5">
        <button
          type="button"
          onClick={onBack ?? (() => window.history.back())}
          aria-label="뒤로가기"
          className="absolute left-3 top-1/2 -translate-y-1/2 p-2"
        >
          <img src={ChevronLeft} alt="" className="w-5 h-5" />
        </button>
        <h1 className="text-sub-tit-3 font-bold text-grey-11 truncate max-w-[70%]">
          {title}
        </h1>
        {/* 메인 헤더(RootLayout의 MobileHeader)와 똑같은 메뉴 버튼 — 같은 드로어를 연다. */}
        {showMenuButton && (
          <button
            type="button"
            onClick={openDrawer}
            aria-label="메뉴 열기"
            className="absolute right-3 top-1/2 -translate-y-1/2 p-2"
          >
            <img src={IcoMenu} alt="" className="w-6 h-6" />
          </button>
        )}
      </div>
    </div>
  );
}
