import { useNavigate } from "react-router";
import ChevronLeft from "@/assets/mob-icon/chevron-left.svg";

export default function MobilePageHeader({ title, onBack, className = "" }) {
  const navigate = useNavigate();

  return (
    <div className={`relative flex items-center justify-center px-5 pt-4.5 pb-2 ${className}`}>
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
