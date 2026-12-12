import { useCallback, useEffect, useRef, useState } from "react";
import floatingDefault from "@/assets/web-icon/floating-default.svg";
import floatingHover from "@/assets/web-icon/floating-hover.svg";

const SECTION_SELECTOR = "[data-home-section]";
// 현재 섹션 판정 기준점을 "헤더 바로 아래에서 조금 떨어진 지점"으로 둔다 — 뷰포트
// 높이/브라우저 배율이 달라도(디바이스마다 innerHeight가 다름) 늘 같은 기준이 된다.
// innerHeight/2(뷰포트 중앙)를 기준으로 삼으면, 섹션 높이가 뷰포트보다 작은 환경(큰
// 모니터·낮은 배율)에서 중앙이 다음 섹션까지 넘어가 버려 엉뚱한 곳에서 스냅이 끊겼다.
const DETECTION_BUFFER = 24;

/** 데스크톱 헤더가 지금 실제로 차지하는 높이(숨김 상태면 0) — RootLayout이 실측해
 * 내려주는 --header-offset을 그대로 읽는다. 스크롤 목적지 계산에 고정값(예: 72px)을
 * 쓰면 헤더가 스크롤 방향에 따라 숨겨졌다 나타났다 할 때 그만큼 어긋난다. */
function getHeaderOffset() {
  const el = document.querySelector(SECTION_SELECTOR);
  if (!el) return 0;
  return parseFloat(getComputedStyle(el).getPropertyValue("--header-offset")) || 0;
}

export default function SectionDots() {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [sectionCount, setSectionCount] = useState(0);
  const [isDark, setIsDark] = useState(false);
  const isScrollingRef = useRef(false);
  const lastWheelTimeRef = useRef(0);

  const scrollToSectionRef = useCallback((index) => {
    const sections = Array.from(document.querySelectorAll(SECTION_SELECTOR));
    const target = sections[index];
    if (!target) return;
    isScrollingRef.current = true;
    window.scrollTo({ top: target.offsetTop - getHeaderOffset(), behavior: "smooth" });
    setTimeout(() => {
      isScrollingRef.current = false;
    }, 800);
  }, []);

  useEffect(() => {
    function update() {
      // 데스크톱 전용 기능이다 — data-home-section은 모바일에서도 DOM에 그대로 있고
      // (hidden md:flex로 화면에서만 숨김) display:none이면 offsetTop이 전부 0이 돼서
      // 판정이 깨진다. 모바일 너비에서는 아예 계산하지 않는다.
      if (window.innerWidth < 768) {
        setSectionCount(0);
        return;
      }
      const sections = Array.from(document.querySelectorAll(SECTION_SELECTOR));
      if (sections.length === 0) return;
      const scrollPos = window.scrollY + getHeaderOffset() + DETECTION_BUFFER;

      // 푸터 영역(페이지 끝)에 있으면 활성화된 점이 없도록 설정
      const pageHeight = document.documentElement.scrollHeight;
      if (window.scrollY + window.innerHeight > pageHeight - 200) {
        setCurrentIndex(sections.length);
        setSectionCount(sections.length);
        return;
      }

      let idx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= scrollPos) idx = i;
      }
      setCurrentIndex(idx);
      setSectionCount(sections.length);
      setIsDark(sections[idx].dataset.dot === "dark");
    }

    function onWheel(e) {
      if (window.innerWidth < 768) return;
      const now = Date.now();
      if (now - lastWheelTimeRef.current < 600) return;
      lastWheelTimeRef.current = now;

      if (isScrollingRef.current) return;

      const sections = Array.from(document.querySelectorAll(SECTION_SELECTOR));
      if (sections.length === 0) return;

      // 현재 스크롤 위치에서 가장 가까운 섹션 찾기
      const scrollPos = window.scrollY + getHeaderOffset() + DETECTION_BUFFER;
      let currentIdx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= scrollPos) currentIdx = i;
      }

      let nextIndex = currentIdx;
      if (e.deltaY > 0) {
        if (currentIdx < sections.length - 1) nextIndex = currentIdx + 1;
        else return;
      } else if (e.deltaY < 0) {
        if (currentIdx > 0) nextIndex = currentIdx - 1;
        else return;
      }

      e.preventDefault();
      scrollToSectionRef(nextIndex);
    }

    update();
    window.addEventListener("scroll", update, { passive: true });
    window.addEventListener("resize", update);
    window.addEventListener("wheel", onWheel, { passive: false });

    return () => {
      window.removeEventListener("scroll", update);
      window.removeEventListener("resize", update);
      window.removeEventListener("wheel", onWheel);
    };
  }, [currentIndex, scrollToSectionRef]);

  const scrollToTop = useCallback(() => {
    window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);

  if (sectionCount === 0) return null;

  const isFooterArea = currentIndex >= sectionCount;
  // 점점점 색 버전: 메인/찾아오시는 길(어두운 배경)은 화이트, 중간 섹션들은
  // 메인컬러, 푸터 영역은 디폴트 색 + 60% 투명도로 숨기지 않고 보여준다.
  const dotVariant = isFooterArea ? "footer" : isDark ? "white" : "primary";

  return (
    <>
      <div className={`hidden md:flex fixed left-8 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-4 transition-opacity ${
        dotVariant === "footer" ? "opacity-60 hover:opacity-100" : "opacity-70 hover:opacity-100"
      }`}>
        {Array.from({ length: sectionCount }).map((_, idx) => (
          <button
            key={idx}
            onClick={() => scrollToSectionRef(idx)}
            aria-label={`섹션 ${idx + 1}로 이동`}
            className={`w-2 h-2 rounded-full transition-all ${
              currentIndex === idx
                ? dotVariant === "white"
                  ? "ring-5 ring-blue-2 bg-white"
                  : dotVariant === "primary"
                    ? "ring-5 ring-blue-2 bg-primary"
                    : "ring-5 ring-blue-2 bg-primary-darker"
                : dotVariant === "white"
                  ? "bg-white/40 hover:bg-white/70"
                  : dotVariant === "primary"
                    ? "bg-primary/30 hover:bg-primary/60"
                    : "bg-bluegrey-3 hover:bg-grey-6"
            }`}
          />
        ))}
      </div>
      <button
        type="button"
        onClick={scrollToTop}
        aria-label="맨 위로 이동"
        className={`hidden md:flex fixed right-8 bottom-30 z-40 items-center justify-center transition-all group ${
          currentIndex >= sectionCount ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
        style={{ animation: "floatBounce 0.8s ease-in-out infinite" }}
      >
        <style>{`
          @keyframes floatBounce {
            0%, 100% { transform: translateY(0); }
            50% { transform: translateY(-5px); }
          }
        `}</style>
        <img
          src={floatingDefault}
          alt="위로"
          className="w-16 h-16 group-hover:hidden transition-all"
          style={{ filter: "var(--shadow-drop-icon)" }}
        />
        <img
          src={floatingHover}
          alt="위로"
          className="w-16 h-16 hidden group-hover:block transition-all"
          style={{ filter: "var(--shadow-drop-icon)" }}
        />
      </button>
    </>
  );
}
