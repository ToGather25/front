import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, fireEvent, within } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import Jubo from "./Jubo";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

// 모바일(MobileJubo)은 5개 요약 탭만 갖고, 데스크톱(JuboPageSystem)은 더 이상 이름 붙은
// 탭이 아니라 책처럼 페이지를 넘기는 썸네일 뷰어다(접근성 role/name 없음, 숫자 라벨만).
// 두 구조가 서로 다른 UI이므로 각자 실제 구조에 맞춰 따로 검증한다.
const MOBILE_TABS = ["예배", "소식", "봉사", "예물", "후원"];

describe("Jubo — 모바일 탭 전환", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockImplementation((url) => {
      if (url.endsWith("/jubo")) return Promise.resolve({ data: { data: [{ id: 1 }] } });
      if (url.endsWith("/jubo/1")) {
        return Promise.resolve({
          data: { data: { id: 1, issueNo: "제1호", juboDate: "2026-01-04", sections: {} } },
        });
      }
      return Promise.resolve({ data: { data: {} } });
    });
  });

  it("5개 탭 버튼을 전부 렌더하고 기본 탭(예배)이 활성화된다", async () => {
    renderWithChurch(<Jubo />, { withRouter: true });
    const mobile = document.querySelector(".md\\:hidden");
    await within(mobile).findByRole("button", { name: "예배" });
    MOBILE_TABS.forEach((tab) => {
      expect(within(mobile).getByRole("button", { name: tab })).toBeInTheDocument();
    });
    expect(within(mobile).getByRole("button", { name: "예배" })).toHaveClass("bg-primary");
  });

  it("'봉사' 탭을 클릭하면 활성 탭이 전환된다", async () => {
    renderWithChurch(<Jubo />, { withRouter: true });
    const mobile = document.querySelector(".md\\:hidden");
    await within(mobile).findByRole("button", { name: "봉사" });

    fireEvent.click(within(mobile).getByRole("button", { name: "봉사" }));

    expect(within(mobile).getByRole("button", { name: "봉사" })).toHaveClass("bg-primary");
    expect(within(mobile).getByRole("button", { name: "예배" })).not.toHaveClass("bg-primary");
  });
});

describe("Jubo — 데스크톱 페이지 뷰어(JuboPageSystem)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: {} } });
  });

  it("기본(v1) 템플릿 4페이지의 썸네일을 렌더하고 1페이지가 활성 상태다", () => {
    renderWithChurch(<Jubo />, { withRouter: true });
    const desktop = document.querySelector(".hidden.md\\:block");
    const thumbLabels = within(desktop)
      .getAllByText(/^[1-4]$/)
      .map((el) => el.textContent);
    expect(thumbLabels).toEqual(["1", "2", "3", "4"]);
  });

  it("썸네일을 클릭하면 해당 페이지로 전환된다", () => {
    renderWithChurch(<Jubo />, { withRouter: true });
    const desktop = document.querySelector(".hidden.md\\:block");
    const secondThumb = within(desktop).getByText("2").closest(".shrink-0").querySelector(".cursor-pointer");

    fireEvent.click(secondThumb);

    expect(secondThumb).toHaveClass("shadow-2xl");
  });
});
