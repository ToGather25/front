import { useCallback, useEffect, useRef, useState } from "react";
import { numberJosaRo } from "@/utils/korean";
import floatingDefault from "@/assets/web-icon/floating-default.svg";
import floatingHover from "@/assets/web-icon/floating-hover.svg";

const SECTION_SELECTOR = "[data-home-section]";
// 현재 섹션 판정 기준점을 "헤더 바로 아래에서 조금 떨어진 지점"으로 둔다 — 뷰포트
// 높이/브라우저 배율이 달라도(디바이스마다 innerHeight가 다름) 늘 같은 기준이 된다.
// innerHeight/2(뷰포트 중앙)를 기준으로 삼으면, 섹션 높이가 뷰포트보다 작은 환경(큰
// 모니터·낮은 배율)에서 중앙이 다음 섹션까지 넘어가 버려 엉뚱한 곳에서 스냅이 끊겼다.
const DETECTION_BUFFER = 24;

/** 데스크톱 헤더가 지금 실제로 차지하는 높이(숨김 상태면 0) — RootLayout이 실측해
 * 내려주는 --header-offset을 그대로 읽는다. "지금 몇 번째 섹션인지" 판정처럼 현재
 * 순간의 상태가 필요한 곳에 쓴다. */
function getHeaderOffset() {
  const el = document.querySelector(SECTION_SELECTOR);
  if (!el) return 0;
  return parseFloat(getComputedStyle(el).getPropertyValue("--header-offset")) || 0;
}

/** 헤더의 실제 높이(보이든 숨겨져 있든 고정값) — useHideHeaderOnScroll 기준 헤더가
 * "항상 보이는" 상태를 예측할 때 쓴다. */
function getHeaderHeight() {
  const el = document.querySelector(SECTION_SELECTOR);
  if (!el) return 0;
  return parseFloat(getComputedStyle(el).getPropertyValue("--header-height")) || 0;
}

/** 스크롤 목적지에 도착했을 때 헤더가 보여질지 예측한다. useHideHeaderOnScroll은
 * "맨 위 근처"거나 "위로 스크롤 중"이면 헤더를 보여준다 — 하지만 보정은 맨 위(배너)
 * 섹션일 때만 한다. 배너는 애초에 헤더가 그 위에 얹히도록 자기 높이에 헤더 높이를
 * 더해 설계돼 있어 이 보정이 꼭 필요하다. 반면 중간 섹션들은 정확히 1뷰포트 높이라,
 * 여기에도 헤더 높이를 빼버리면(이전 시도) 스크롤이 그만큼 덜 내려가 섹션 "아래쪽"이
 * 화면 밖으로 밀려 잘린다 — 콘텐츠가 통째로 안 보이는 쪽이 훨씬 나쁜 문제라, 중간
 * 섹션은 헤더가 다시 나타나며 맨 위 일부를 잠깐 덮는(흔한 UX) 쪽을 택한다. */
function predictedHeaderOffset(targetIndex) {
  return targetIndex === 0 ? getHeaderHeight() : 0;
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
    window.scrollTo({
      top: target.offsetTop - predictedHeaderOffset(index),
      behavior: "smooth",
    });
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

      const sections = Array.from(document.querySelectorAll(SECTION_SELECTOR));
      if (sections.length === 0) return;

      // 현재 스크롤 위치에서 가장 가까운 섹션 찾기
      const scrollPos = window.scrollY + getHeaderOffset() + DETECTION_BUFFER;
      let currentIdx = 0;
      for (let i = 0; i < sections.length; i++) {
        if (sections[i].offsetTop <= scrollPos) currentIdx = i;
      }

      // 맨 처음/맨 끝 경계에서는 기본 스크롤에 맡긴다(끝 섹션 아래 푸터로 더
      // 내려가거나, 맨 위에서 더 위로 당기는 동작은 막을 이유가 없다).
      const atTopBoundary = e.deltaY < 0 && currentIdx === 0;
      const atBottomBoundary = e.deltaY > 0 && currentIdx === sections.length - 1;
      if (atTopBoundary || atBottomBoundary) return;

      // 쓰로틀/전환 중에도 항상 preventDefault를 호출해 기본 스크롤을 막는다 —
      // 전에는 쓰로틀 구간(600ms)과 전환 중(800ms)에 그냥 return만 해서, 트랙패드
      // 관성 스크롤처럼 짧은 간격으로 휠 이벤트가 몰아칠 때 그 구간의 이벤트들이
      // 기본 스크롤로 새어나가 smooth-scroll 애니메이션과 겹치며 섹션 경계가 아닌
      // 엉뚱한 위치에 멈추는 원인이었다.
      e.preventDefault();

      const now = Date.now();
      if (now - lastWheelTimeRef.current < 600) return;
      lastWheelTimeRef.current = now;
      if (isScrollingRef.current) return;

      const nextIndex = e.deltaY > 0 ? currentIdx + 1 : currentIdx - 1;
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
      <div
        className={`hidden md:flex fixed left-8 top-1/2 -translate-y-1/2 z-40 flex-col items-center gap-4 transition-opacity ${
          dotVariant === "footer" ? "opacity-60 hover:opacity-100" : "opacity-70 hover:opacity-100"
        }`}
      >
        {Array.from({ length: sectionCount }).map((_, idx) => (
          <button
            key={idx}
            onClick={() => scrollToSectionRef(idx)}
            aria-label={`섹션 ${idx + 1}${numberJosaRo(idx + 1)} 이동`}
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
