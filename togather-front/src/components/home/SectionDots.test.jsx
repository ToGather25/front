import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { render, screen, cleanup } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import SectionDots from "./SectionDots";

// jsdom은 레이아웃을 계산하지 않아 offsetTop이 항상 0이다 — 섹션마다 다른 위치를
// 갖도록 직접 스텁한다. --header-offset은 RootLayout이 실측해 내려주는 CSS 변수라
// jsdom에 진짜 헤더가 없으니 getComputedStyle을 모킹해 흉내낸다.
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
  let realGetComputedStyle;

  beforeEach(() => {
    window.innerWidth = 1280;
    window.scrollY = 0;
    headerOffset = 72;
    realGetComputedStyle = window.getComputedStyle;
    window.getComputedStyle = (el) => {
      const style = realGetComputedStyle(el);
      return {
        ...style,
        getPropertyValue: (prop) =>
          prop === "--header-offset" ? `${headerOffset}px` : style.getPropertyValue(prop),
      };
    };
    window.scrollTo = vi.fn();
  });

  afterEach(() => {
    window.getComputedStyle = realGetComputedStyle;
    cleanup();
  });

  it("점을 클릭하면 고정 72px이 아니라 현재 헤더 높이(--header-offset)만큼 뺀 위치로 스크롤한다", async () => {
    const user = userEvent.setup();
    renderSections([0, 800, 1600]);
    headerOffset = 56; // 헤더가 숨김→노출되며 바뀐 상황을 흉내낸다

    await user.click(await screen.findByRole("button", { name: "섹션 3로 이동" }));

    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1600 - 56, behavior: "smooth" });
  });

  it("뷰포트가 섹션보다 훨씬 커도(큰 모니터) 다음 섹션 계산이 뷰포트 중앙이 아니라 헤더 바로 아래 지점 기준이다", () => {
    window.innerHeight = 2000; // innerHeight/2(1000) 기준이었다면 310+1000=1310이 섹션2(300)
    renderSections([0, 300, 1600]); // 영역 안이라 휠을 내려도 섹션2로 오판해 멈췄을 상황
    window.scrollY = 310; // 두 번째 섹션(300)을 막 지난 지점 — 현재 섹션은 2번

    window.dispatchEvent(new WheelEvent("wheel", { deltaY: 100, cancelable: true, bubbles: true }));

    // 헤더 바로 아래(scrollY+72+24=406) 기준으로는 아직 섹션2(300) 구간이므로, 휠을
    // 내리면 다음 섹션인 3번째(1600)로 스냅해야 한다.
    expect(window.scrollTo).toHaveBeenCalledWith({ top: 1600 - 72, behavior: "smooth" });
  });
});
