import { useNavigate } from "react-router";
import { useMobileDrawer } from "@/contexts/MobileDrawerContext";
import ChevronLeft from "@/assets/mob-icon/chevron-left.svg";
import IcoMenu from "@/assets/mob-icon/menu-01.svg";

export default function MobilePageHeader({ title, onBack, showMenuButton = true, className = "" }) {
  const navigate = useNavigate();
  const openDrawer = useMobileDrawer();

  return (
    // PWA 홈화면 설치(standalone) 시 viewport-fit=cover라 이 헤더가 화면 맨 위(노치/상태바
    // 영역)에 깔릴 수 있다 — safe-area 패딩을 pt-4.5에 더해 그 아래부터 그려지게 한다.
    <div
      className={`relative flex items-center justify-center px-5 ${className}`}
      style={{ paddingTop: "calc(var(--size-18) + env(safe-area-inset-top))" }}
    >
      <button
        type="button"
        onClick={onBack ?? (() => navigate(-1))}
        aria-label="뒤로가기"
        className="absolute left-3 top-3/5 -translate-y-1/2 p-2"
      >
        <img src={ChevronLeft} alt="" className="w-5 h-5" />
      </button>
      <h1 className="text-sub-tit-3 font-bold text-grey-11 truncate max-w-[70%]">{title}</h1>
      {/* 메인 헤더(RootLayout의 MobileHeader)와 똑같은 메뉴 버튼 — 같은 드로어를 연다. */}
      {showMenuButton && (
        <button
          type="button"
          onClick={openDrawer}
          aria-label="메뉴 열기"
          className="absolute right-3 top-3/5 -translate-y-1/2 p-2"
        >
          <img src={IcoMenu} alt="" className="w-6 h-6" />
        </button>
      )}
    </div>
  );
}
