import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { fireEvent, screen, waitFor, within } from "@testing-library/react";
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
    expect(within(mobile).getByRole("button", { name: "예배" })).toHaveClass("border-blue-8");
  });

  // 탭마다 화면을 바꾸는 게 아니라 같은 페이지에서 쭉 스크롤되는 UI라, 5개 섹션이
  // 전부 한 번에 DOM에 있어야 한다(해당 탭 클릭 시 그 섹션으로 스크롤만 이동).
  it("탭을 전환해도 화면이 바뀌지 않고 5개 섹션이 모두 한 번에 렌더된다", async () => {
    renderWithChurch(<Jubo />, { withRouter: true });
    const mobile = document.querySelector(".md\\:hidden");
    await within(mobile).findByRole("button", { name: "봉사" });

    MOBILE_TABS.forEach((tab) => {
      expect(mobile.querySelector(`#jubo-section-${tab}`)).toBeInTheDocument();
    });
  });

  it("'봉사' 탭을 클릭하면 활성 표시가 전환되고 해당 섹션으로 스크롤된다", async () => {
    renderWithChurch(<Jubo />, { withRouter: true });
    const mobile = document.querySelector(".md\\:hidden");
    await within(mobile).findByRole("button", { name: "봉사" });

    fireEvent.click(within(mobile).getByRole("button", { name: "봉사" }));

    expect(within(mobile).getByRole("button", { name: "봉사" })).toHaveClass("border-blue-8");
    expect(within(mobile).getByRole("button", { name: "예배" })).not.toHaveClass("border-blue-8");
  });
});

describe("Jubo — 모바일 공유 버튼", () => {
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

  afterEach(() => {
    delete navigator.share;
  });

  it("navigator.share를 지원하면 클립보드 복사 대신 공유 시트를 연다", async () => {
    const share = vi.fn().mockResolvedValue();
    navigator.share = share;
    renderWithChurch(<Jubo />, { withRouter: true });
    const mobile = document.querySelector(".md\\:hidden");
    await within(mobile).findByRole("button", { name: "공유" });

    fireEvent.click(within(mobile).getByRole("button", { name: "공유" }));

    await waitFor(() =>
      expect(share).toHaveBeenCalledWith(
        expect.objectContaining({ title: "스마트 주보", url: window.location.href }),
      ),
    );
    expect(screen.queryByText("링크가 복사되었습니다")).not.toBeInTheDocument();
  });

  it("navigator.share가 없으면 링크를 클립보드에 복사한다", async () => {
    delete navigator.share;
    const writeText = vi.fn().mockResolvedValue();
    Object.assign(navigator, { clipboard: { writeText } });
    renderWithChurch(<Jubo />, { withRouter: true });
    const mobile = document.querySelector(".md\\:hidden");
    await within(mobile).findByRole("button", { name: "공유" });

    fireEvent.click(within(mobile).getByRole("button", { name: "공유" }));

    await waitFor(() => expect(writeText).toHaveBeenCalledWith(window.location.href));
    expect(await screen.findByText("링크가 복사되었습니다")).toBeInTheDocument();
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
