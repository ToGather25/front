import { useNavigate } from "react-router";
import ChevronLeft from "@/assets/mob-icon/chevron-left.svg";

export default function MobilePageHeader({ title, onBack, className = "" }) {
  const navigate = useNavigate();

  return (
    // PWA 홈화면 설치(standalone) 시 viewport-fit=cover라 이 헤더가 화면 맨 위(노치/상태바
    // 영역)에 깔릴 수 있다 — safe-area 패딩을 pt-4.5에 더해 그 아래부터 그려지게 한다.
    <div
      className={`relative flex items-center justify-center px-5 pb-2 ${className}`}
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
    </div>
  );
}
