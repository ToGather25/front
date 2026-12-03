import { describe, it, expect, beforeAll } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import defaultConfig from "@/config/church.config";
import MainBanner from "./MainBanner";

// MainBanner는 제목 줄바꿈 여부를 재려고 canvas 2d context로 measureText를 쓴다.
// jsdom은 canvas 2d context를 구현하지 않아 getContext가 null을 반환하므로 최소 스텁으로 채운다.
beforeAll(() => {
  HTMLCanvasElement.prototype.getContext = () => ({
    font: "",
    measureText: () => ({ width: 0 }),
  });
});

// church.profile은 ChurchProvider가 부팅 시 /church/profile을 조회해 채우는데,
// initialChurch를 넘기면 그 fetch 자체를 생략한다(ChurchContext.jsx 참고) — 그래서
// api 모킹이 아니라 renderWithChurch의 church 옵션으로 profile을 직접 주입해 검증한다.
function renderBanner(profile) {
  return renderWithChurch(<MainBanner />, {
    withRouter: true,
    church: { ...defaultConfig, profile },
  });
}

describe("MainBanner — 홈 히어로 배너", () => {
  it("representativeImageUrl이 있으면 배경 이미지로 사용한다", () => {
    const { container } = renderBanner({ representativeImageUrl: "https://example.com/hero.jpg" });
    expect(container.querySelector("img").getAttribute("src")).toBe(
      "https://example.com/hero.jpg",
    );
  });

  it("representativeImageUrl이 없으면 기본 배너 이미지를 유지한다", () => {
    const { container } = renderBanner(undefined);
    expect(container.querySelector("img").getAttribute("src")).not.toBe(
      "https://example.com/hero.jpg",
    );
  });

  it("성경구절 텍스트는 API와 무관하게 정적 문구를 그대로 보여준다", () => {
    renderBanner(undefined);
    expect(
      screen.getByText((_, el) => el?.textContent === defaultConfig.mainBanner.subtitle),
    ).toBeInTheDocument();
  });
});
