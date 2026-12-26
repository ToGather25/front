import { useEffect, useState } from "react";
import { useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import SearchSuggestionsPanel from "@/components/common/SearchSuggestionsPanel";
import IcoSearch from "@/assets/web-icon/search-white.svg";

// church.config.js의 mainBanner.titleFont 값 → 실제 CSS font-family/weight
const TITLE_FONTS = {
  "nanum-myeongjo": { family: "'Nanum Myeongjo', serif", weight: 800 },
  "cafe24-shiningstar": { family: "'Cafe24 Shiningstar', sans-serif", weight: 400 },
  "cafe24-ssurround-air": { family: "'Cafe24 Ssurround Air', sans-serif", weight: 400 },
};

export default function MainBanner() {
  const navigate = useNavigate();
  const { church } = useChurch();
  const { title, subtitle, titleFont } = church.mainBanner;
  const titleFontStyle = TITLE_FONTS[titleFont] ?? TITLE_FONTS["nanum-myeongjo"];
  const bgImage = church.profile?.representativeImageUrl;
  const [honorBreaks, setHonorBreaks] = useState(true);
  const [searchActive, setSearchActive] = useState(false);
  const [query, setQuery] = useState("");

  // 엔터/검색 아이콘 제출 둘 다 여기로 — 추천 목록에서 어떤 항목을 고르든 상관없이
  // 항상 검색 결과 페이지로 보낸다(특정 화면으로 바로 건너뛰지 않는다).
  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setSearchActive(false);
    setQuery("");
    void navigate(`/검색?q=${encodeURIComponent(trimmed)}`);
  };

  // 제목에 들어간 줄바꿈(\n)은 한 줄로 이어붙였을 때 화면 절반을 넘게
  // 채우는 경우에만 실제로 반영한다 — 짧은 제목이 의도치 않게 둘로
  // 쪼개지는 것을 막기 위함.
  useEffect(() => {
    const measure = () => {
      const canvas = document.createElement("canvas");
      const ctx = canvas.getContext("2d");
      ctx.font = `${titleFontStyle.weight} 80px ${titleFontStyle.family}`;
      const singleLineWidth = ctx.measureText(title.replace(/\n/g, " ")).width;
      setHonorBreaks(singleLineWidth > window.innerWidth / 2);
    };
    measure();
    window.addEventListener("resize", measure);
    return () => window.removeEventListener("resize", measure);
  }, [title, titleFontStyle]);

  return (
    <section
      className="relative bg-black overflow-hidden"
      style={{
        marginTop: "calc(-1 * var(--header-height, 0px))",
        height: "calc(95vh + var(--header-height, 0px))",
      }}
    >
      <style>{`
        @keyframes heroPan {
          from { transform: scale(1.04) translateX(-1%); }
          to   { transform: scale(1.04) translateX(1%); }
        }
      `}</style>

      {/* Background image — 없으면 section의 bg-black이 그대로 배경이 된다 */}
      {bgImage && (
        <div className="absolute inset-0">
          <img
            src={bgImage}
            alt=""
            className="w-full h-full object-cover"
            style={{ animation: "heroPan 18s ease-in-out infinite alternate" }}
          />
        </div>
      )}

      {/* Vignette overlay */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background: [
            "linear-gradient(180deg, rgba(0,0,0,.20) 0%, rgba(0,0,0,0) 30%, rgba(0,0,0,.55) 70%, rgba(0,0,0,.85) 100%)",
            "radial-gradient(80% 60% at 80% 30%, rgba(0,0,0,0) 0%, rgba(0,0,0,.55) 100%)",
          ].join(","),
        }}
      />

      {/* Header scrim — 배너 이미지가 밝은 계열이어도 그 위 투명 헤더의 흰색
          메뉴 글자가 항상 구분되도록, 위 비네트와 별개로 헤더 높이만큼만
          확실하게 어둡게 깐다. 이미지 밝기에 의존하지 않는 고정 대비. */}
      <div
        className="absolute inset-x-0 top-0 pointer-events-none"
        style={{
          height: "var(--header-height, var(--size-88))",
          background: "linear-gradient(180deg, rgba(0,0,0,.45) 0%, rgba(0,0,0,.15) 75%, rgba(0,0,0,0) 100%)",
        }}
      />

      {/* Content */}
      {/* 열릴 때(검색 활성화)는 빠르게, 닫힐 때(배너 복귀)는 천천히 — 각 상태 쪽 class에
          duration을 따로 둬서 전환 방향마다 다른 속도를 쓴다(전환은 "도착할" 상태의
          duration을 따른다). */}
      <div
        className={`relative h-full max-w-[var(--size-1400)] mx-auto px-10 short:px-20 flex flex-col justify-center transition-[padding-top] ease-out ${
          searchActive ? "pt-0 duration-500" : "pt-[var(--size-240)] short:pt-[var(--size-60)] duration-[1000ms]"
        }`}
      >
        <div
          className={`overflow-hidden transition-all ease-out ${
            searchActive ? "max-h-0 opacity-0 duration-500" : "max-h-[var(--size-420)] opacity-100 duration-[3000ms]"
          }`}
        >
          {/* Verse */}
          <p
            className={`m-0 text-white tracking-[var(--size-neg-2)] text-[length:var(--size-55)] short:text-[length:var(--size-44)] ${
              honorBreaks ? "leading-[1.25]" : "leading-[1.12]"
            }`}
            style={{
              fontFamily: titleFontStyle.family,
              fontWeight: titleFontStyle.weight,
              whiteSpace: honorBreaks ? "pre-line" : "normal",
              textShadow: "var(--shadow-banner-text)",
            }}
          >
            {honorBreaks ? title : title.replace(/\n/g, " ")}
          </p>

          {/* Citation */}
          <div
            className="mt-5 short:mt-3 ml-2 text-sub-tit-5 short:text-body-3 leading-[1.7]"
            style={{ color: "rgba(255,255,255,.85)", whiteSpace: "pre-line", maxWidth: "var(--size-720)" }}
          >
            {subtitle}
          </div>
        </div>

        {/* Search bar */}
        <form onSubmit={handleSearch} className="relative mt-15 short:mt-10 w-full max-w-[var(--size-460)] short:max-w-[var(--size-420)]">
          <div
            className="flex items-center gap-3 px-6 short:px-5 rounded-full transition-all duration-200 w-full h-[var(--size-56)]"
            style={{
              background: searchActive ? "rgba(255,255,255,0.5)" : "rgba(255,255,255,0.3)",
            }}
          >
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onFocus={() => setSearchActive(true)}
              onBlur={() => setSearchActive(false)}
              onKeyDown={(e) => e.key === "Escape" && e.currentTarget.blur()}
              placeholder="원하는 기능을 검색해보세요"
              className={`flex-1 bg-transparent border-0 outline-none text-body-1 short:text-body-3 ${
                searchActive ? "text-white placeholder:text-white caret-white" : "text-white/70 placeholder:text-white/60"
              }`}
            />
            {searchActive && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setSearchActive(false);
                }}
                className="text-body-4 font-medium text-white/80 hover:text-white transition-colors shrink-0"
              >
                취소
              </button>
            )}
            <button type="submit" aria-label="검색">
              <img src={IcoSearch} className="w-[var(--size-22)] h-[var(--size-22)] short:w-[var(--size-20)] short:h-[var(--size-20)] shrink-0 opacity-70" alt="" />
            </button>
          </div>

          {searchActive && (
            <SearchSuggestionsPanel
              query={query}
              onNavigate={(to) => {
                setSearchActive(false);
                setQuery("");
                void navigate(to);
              }}
              className="absolute left-0 right-0 top-full mt-2 z-30"
            />
          )}
        </form>
      </div>
    </section>
  );
}
