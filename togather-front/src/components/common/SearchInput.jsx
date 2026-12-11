import IcoSearch from "@/assets/web-icon/search-grey.svg";

/**
 * 공용 검색창 — 스마트 주보 목록 화면(JuboList.jsx) 디자인을 기준으로 통일한다.
 * 메인(홈)과 교회행사 검색창은 각자 고유 디자인을 유지하므로 이 컴포넌트를 쓰지 않는다.
 */
export default function SearchInput({
  value,
  onChange,
  placeholder,
  onClear,
  className = "",
  inputClassName = "",
}) {
  return (
    <div className={`relative ${className}`}>
      <img
        src={IcoSearch}
        className="absolute left-3 md:left-4 top-1/2 -translate-y-1/2 w-3.5 h-3.5 md:w-4 md:h-4"
        alt=""
      />
      <input
        type="text"
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        className={`w-full h-10 md:h-[var(--size-46)] pl-9 md:pl-10 ${onClear ? "pr-9 md:pr-10" : "pr-4"} bg-white border border-bluegrey-3 rounded-xl text-body-5 md:text-body-3 text-grey-9 placeholder:text-grey-5 focus:border-blue-6 outline-none transition-all ${inputClassName}`}
      />
      {onClear && value && (
        <button
          type="button"
          onClick={onClear}
          aria-label="검색어 지우기"
          className="absolute right-3 md:right-4 top-1/2 -translate-y-1/2 w-4 h-4 rounded-full bg-bluegrey-7 text-white text-[length:var(--size-10)] leading-none flex items-center justify-center"
        >
          ✕
        </button>
      )}
    </div>
  );
}
