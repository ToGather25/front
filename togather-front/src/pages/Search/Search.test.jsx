import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import Search from "./Search";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

function page(content, overrides = {}) {
  return {
    data: {
      data: {
        content,
        pageInfo: {
          page: 0,
          size: 20,
          totalElements: content.length,
          totalPages: 1,
          hasNext: false,
          hasPrevious: false,
          ...overrides,
        },
      },
    },
  };
}

describe("Search — 통합 검색 결과 화면", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("검색어가 없으면 안내만 보여주고 API를 호출하지 않는다", () => {
    renderWithChurch(<Search />, { withRouter: true });
    expect(screen.getByText("검색어를 입력해 주세요.")).toBeInTheDocument();
    expect(api.get).not.toHaveBeenCalled();
  });

  it("내부 경로 결과는 Link로, YouTube 결과는 새 탭 외부 링크로 렌더한다", async () => {
    api.get.mockResolvedValue(
      page([
        { id: "sermon:1", type: "SERMON", title: "믿음으로 사는 삶", snippet: "로마서 8장", url: "/말씀/설교/v1" },
        {
          id: "youtube:v2",
          type: "YOUTUBE",
          title: "수요 기도회",
          snippet: null,
          url: "https://www.youtube.com/watch?v=v2",
        },
      ]),
    );
    renderWithChurch(<Search />, { withRouter: true, initialEntries: ["/검색?q=테스트검색"] });

    const internalLink = await screen.findByRole("link", { name: /믿음으로 사는 삶/ });
    expect(internalLink).toHaveAttribute("href", "/말씀/설교/v1");

    const ytLink = screen.getByRole("link", { name: /수요 기도회/ });
    expect(ytLink).toHaveAttribute("href", "https://www.youtube.com/watch?v=v2");
    expect(ytLink).toHaveAttribute("target", "_blank");

    expect(api.get).toHaveBeenCalledWith("/church/search", {
      params: { q: "테스트검색", type: undefined, page: 0, size: 20 },
    });
  });

  it("결과가 0건이면 결과 없음 문구를 보여준다", async () => {
    api.get.mockResolvedValue(page([]));
    renderWithChurch(<Search />, { withRouter: true, initialEntries: ["/검색?q=존재하지않는검색어"] });

    expect(await screen.findByText("'존재하지않는검색어'에 대한 검색 결과가 없습니다.")).toBeInTheDocument();
  });

  it("검색 요청이 실패하면 오류 문구를 보여준다", async () => {
    api.get.mockRejectedValue(new Error("network error"));
    renderWithChurch(<Search />, { withRouter: true, initialEntries: ["/검색?q=오류테스트"] });

    expect(
      await screen.findByText("검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("검색어를 다시 입력해 제출하면 페이지가 0으로 초기화된다", async () => {
    const manyResults = Array.from({ length: 21 }, (_, i) => ({
      id: `sermon:${i}`,
      type: "SERMON",
      title: `설교 ${i}`,
      snippet: null,
      url: `/말씀/설교/v${i}`,
    }));
    api.get.mockResolvedValue(page(manyResults.slice(0, 20), { totalElements: 21, hasNext: true }));
    const user = userEvent.setup();
    renderWithChurch(<Search />, { withRouter: true, initialEntries: ["/검색?q=설교"] });
    await user.click(await screen.findByRole("button", { name: "다음 페이지" }));
    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(
        "/church/search",
        expect.objectContaining({ params: expect.objectContaining({ page: 1 }) }),
      ),
    );

    const input = screen.getByPlaceholderText("예배, 주보, 성경, 오시는 길…");
    await user.clear(input);
    await user.type(input, "새검색어{enter}");

    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(
        "/church/search",
        expect.objectContaining({ params: expect.objectContaining({ page: 0, q: "새검색어" }) }),
      ),
    );
  });
});
