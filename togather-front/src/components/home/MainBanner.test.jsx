import { describe, it, expect, vi } from "vite-plus/test";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import defaultConfig from "@/config/church.config";
import MainBanner from "./MainBanner";

const navigateSpy = vi.fn();
vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => navigateSpy,
  };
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

  it("타이틀에 줄바꿈(\\n)이 있으면 그대로 두 줄로 보여준다(관리자가 입력한 줄바꿈 존중)", () => {
    renderWithChurch(<MainBanner />, {
      withRouter: true,
      church: { ...defaultConfig, mainBanner: { ...defaultConfig.mainBanner, title: "한 줄\n두 줄" } },
    });
    const titleEl = screen.getByText((_, el) => el?.textContent === "한 줄\n두 줄");
    expect(titleEl).toHaveStyle({ whiteSpace: "pre-line" });
  });

  it("성경구절 텍스트는 API와 무관하게 정적 문구를 그대로 보여준다", () => {
    renderBanner(undefined);
    expect(
      screen.getByText((_, el) => el?.textContent === defaultConfig.mainBanner.subtitle),
    ).toBeInTheDocument();
  });

  it("검색창에서 엔터를 누르면 특정 화면이 아니라 검색 결과 페이지로 이동한다", async () => {
    renderBanner(undefined);
    const user = userEvent.setup();
    const input = screen.getByPlaceholderText("원하는 기능을 검색해보세요");
    await user.type(input, "예배");
    fireEvent.submit(input.closest("form"));
    expect(navigateSpy).toHaveBeenCalledWith("/검색?q=%EC%98%88%EB%B0%B0");
  });

  it("검색 아이콘을 눌러도 검색 결과 페이지로 이동한다", async () => {
    renderBanner(undefined);
    const user = userEvent.setup();
    const input = screen.getByPlaceholderText("원하는 기능을 검색해보세요");
    await user.type(input, "주보");
    await user.click(screen.getByRole("button", { name: "검색" }));
    expect(navigateSpy).toHaveBeenCalledWith("/검색?q=%EC%A3%BC%EB%B3%B4");
  });
});
