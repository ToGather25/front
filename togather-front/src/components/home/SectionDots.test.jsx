import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SectionDots from "./SectionDots";

// jsdom은 레이아웃을 계산하지 않아 offsetTop이 항상 0이다 — 섹션마다 다른 위치를
// 갖도록 직접 스텁한다. --header-offset/--header-height는 RootLayout이 실측해
// 내려주는 CSS 변수라 jsdom에 진짜 헤더가 없으니 getComputedStyle을 모킹해 흉내낸다.
function mockSection(el, offsetTop) {
  Object.defineProperty(el, "offsetTop", { configurable: true, value: offsetTop });
}

function renderSections(offsets) {
  const { container } = render(
    <>
      {offsets.map((_, i) => (
        <div key={i} data-home-section data-dot={i === 0 ? "dark" : undefined} />
      ))}
      <SectionDots />
    </>,
  );
  const sections = Array.from(container.querySelectorAll("[data-home-section]"));
  sections.forEach((el, i) => mockSection(el, offsets[i]));
  return { container, sections };
}

describe("SectionDots — 데스크톱 섹션 스냅 스크롤", () => {
  let headerOffset;
  let headerHeight;
  let realGetComputedStyle;

  beforeEach(() => {
    window.innerWidth = 1280;
    window.scrollY = 0;
    headerOffset = 72;
    headerHeight = 72;
    // jsdom은 실제 레이아웃이 없어 document.documentElement.scrollHeight가 항상 0이다
    // — "푸터 영역(페이지 끝)" 판정(scrollY+innerHeight > pageHeight-200)이 그 영향으로
    // 늘 참이 되어 currentIndex가 실제 스크롤 위치와 무관하게 footer index로 고정돼
    // 버린다. 실제 브라우저와 같은 결과가 나오도록 충분히 큰 값으로 스텁한다.
    Object.defineProperty(document.documentElement, "scrollHeight", {
      configurable: true,
      value: 5000,
    });
    realGetComputedStyle = window.getComputedStyle;
    window.getComputedStyle = (el) => {
      const style = realGetComputedStyle(el);
      return {
        ...style,
        getPropertyValue: (prop) => {
          if (prop === "--header-offset") return `${headerOffset}px`;
          if (prop === "--header-height") return `${headerHeight}px`;
          return style.getPropertyValue(prop);
        },
      };
    };
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    window.getComputedStyle = realGetComputedStyle;
    cleanup();
  });

  it("아래로 이동하면(헤더가 사라질 목적지) 오프셋 없이 섹션의 정확한 위치로 스크롤한다", async () => {
    const user = userEvent.setup();
    renderSections([0, 800, 1600]);

    await user.click(await screen.findByRole("button", { name: "섹션 3으로 이동" }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1600, behavior: "smooth" });
  });

  it("맨 위(0번째)로 이동하면 헤더가 다시 보일 것으로 예측해 고정 72px이 아니라 실측 헤더 높이(--header-height)만큼 뺀 위치로 스크롤한다", async () => {
    const user = userEvent.setup();
    renderSections([0, 800, 1600]);
    headerHeight = 56; // 교회마다 헤더 높이가 다를 수 있음을 흉내낸다

    await user.click(await screen.findByRole("button", { name: "섹션 1로 이동" }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 0 - 56, behavior: "smooth" });
  });

  it("위로 스크롤해도 0번째가 아니면 오프셋 없이 그 섹션의 정확한 위치로 스크롤한다(아래쪽이 잘리지 않도록)", () => {
    renderSections([0, 800, 1600]);
    window.scrollY = 1600; // 현재 3번째 섹션
    headerHeight = 80;

    window.dispatchEvent(
      new WheelEvent("wheel", { deltaY: -100, cancelable: true, bubbles: true }),
    );

    // 2번째 섹션(800)으로 올라간다. 위로 스크롤하면 헤더가 다시 나타나 섹션 맨 위
    // 일부를 잠깐 덮을 수는 있지만(흔한 UX), 중간 섹션은 정확히 1뷰포트 높이라 여기서
    // 헤더 높이를 또 빼면 그만큼 섹션 "아래쪽"이 화면 밖으로 밀려 잘려버린다 — 그래서
    // 0번째(배너)가 아니면 보정하지 않는다.
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 800, behavior: "smooth" });
  });

  it("뷰포트가 섹션보다 훨씬 커도(큰 모니터) 다음 섹션 계산이 뷰포트 중앙이 아니라 헤더 바로 아래 지점 기준이다", () => {
    window.innerHeight = 2000; // innerHeight/2(1000) 기준이었다면 310+1000=1310이 섹션2(300)
    renderSections([0, 300, 1600]); // 영역 안이라 휠을 내려도 섹션2로 오판해 멈췄을 상황
    window.scrollY = 310; // 두 번째 섹션(300)을 막 지난 지점 — 현재 섹션은 2번

    window.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true, bubbles: true }));

    // 헤더 바로 아래(scrollY+72+24=406) 기준으로는 아직 섹션2(300) 구간이므로, 휠을
    // 내리면 다음 섹션인 3번째(1600)로 스냅해야 한다. 아래로 이동하는 목적지라
    // 헤더는 사라질 것으로 예측되어 오프셋 없이 그 위치 그대로다.
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1600, behavior: "smooth" });
  });

  it("쓰로틀 구간 중에 몰아치는 휠 이벤트도 기본 스크롤로 새지 않도록 막는다(트랙패드 관성 스크롤 대비)", () => {
    renderSections([0, 800, 1600]);

    const first = new WheelEvent("wheel", { deltaY: 100, cancelable: true, bubbles: true });
    window.dispatchEvent(first);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);

    // 600ms 쓰로틀 안쪽(트랙패드 관성 스크롤이 짧은 간격으로 보내는 추가 이벤트들)에서도
    // 새 스냅은 트리거하지 않지만, preventDefault는 호출해 네이티브 스크롤이 섞이지 않게 한다.
    const second = new WheelEvent("wheel", { deltaY: 100, cancelable: true, bubbles: true });
    window.dispatchEvent(second);
    expect(second.defaultPrevented).toBe(true);
    expect(window.scrollTo).toHaveBeenCalledTimes(1);
  });
});
