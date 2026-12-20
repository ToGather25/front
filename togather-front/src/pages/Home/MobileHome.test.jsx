import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MobileHome from "./MobileHome";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const navigateSpy = vi.fn();
vi.mock("react-router", async (importOriginal) => {
  const actual = await importOriginal();
  return {
    ...actual,
    useNavigate: () => navigateSpy,
  };
});

describe("MobileHome — 모바일 홈", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("공지 알림 섹션에서 쓸 수 있도록 넉넉한 limit으로 공지를 조회한다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("/notices")) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 1,
                type: "공지",
                featured: false,
                title: "테스트 공지",
                body: "내용",
                date: "2026-08-01",
                author: "사무실",
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    renderWithChurch(<MobileHome />, { withRouter: true });

    expect(await screen.findByText("공지 알림")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining("/notices"), {
      params: { limit: 10 },
    });
  });

  // 회귀 테스트 — 맨 위 공지 줄의 핀 아이콘이 featured 여부와 무관하게 항상(목록의 첫
  // 항목이기만 하면) 붙어 있었다. 고정이 아닌 공지만 있을 때는 핀이 보이면 안 된다.
  it("고정(featured)이 아닌 공지만 있으면 맨 위 줄에 핀 아이콘이 보이지 않는다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("/notices")) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 1,
                type: "공지",
                featured: false,
                title: "고정 아닌 공지",
                body: "내용",
                date: "2026-08-01",
                author: "사무실",
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    const { container } = renderWithChurch(<MobileHome />, { withRouter: true });

    expect(await screen.findByText("고정 아닌 공지")).toBeInTheDocument();
    expect(container.querySelector('[data-testid="notice-pin-icon"]')).not.toBeInTheDocument();
  });

  it("고정(featured) 공지가 있으면 최신순과 무관하게 맨 위로 올라오고 핀 아이콘이 붙는다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("/notices")) {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 1,
                type: "공지",
                featured: false,
                title: "최신 공지(고정 아님)",
                body: "내용",
                date: "2026-08-10",
                author: "사무실",
              },
              {
                id: 2,
                type: "공지",
                featured: true,
                title: "고정 공지",
                body: "내용",
                date: "2026-08-01",
                author: "사무실",
              },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    const { container } = renderWithChurch(<MobileHome />, { withRouter: true });

    expect(await screen.findByText("고정 공지")).toBeInTheDocument();
    expect(container.querySelector('[data-testid="notice-pin-icon"]')).toBeInTheDocument();
  });

  it("이번 주 말씀 섹션에서 최신 발행 주보의 대표 설교 본문을 성구로 보여준다", async () => {
    api.get.mockImplementation((url) => {
      if (url.endsWith("/jubo")) {
        return Promise.resolve({
          data: {
            data: [{ id: 7, issueNo: "제10-7", juboDate: "2026-07-12", title: "", scripture: "" }],
          },
        });
      }
      if (url.endsWith("/jubo/7")) {
        return Promise.resolve({
          data: {
            data: {
              id: 7,
              issueNo: "제10-7",
              juboDate: "2026-07-12",
              title: "",
              scripture: "",
              sections: {
                SERMON_NOTE: { title: "부활의 능력", scripture: "로마서 9:15", outline: [] },
              },
            },
          },
        });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    renderWithChurch(<MobileHome />, { withRouter: true });
    expect(await screen.findByText("이번 주 말씀")).toBeInTheDocument();
    expect(await screen.findByText(/로마서 9:15/)).toBeInTheDocument();
  });

  it("발행된 주보가 하나도 없으면 '아직 준비된 말씀이 없습니다'를 보여준다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    renderWithChurch(<MobileHome />, { withRouter: true });
    expect(await screen.findByText("아직 준비된 말씀이 없습니다")).toBeInTheDocument();
  });

  it("검색창에서 엔터를 누르면 특정 화면이 아니라 검색 결과 페이지로 이동한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    renderWithChurch(<MobileHome />, { withRouter: true });
    const user = userEvent.setup();
    const input = screen.getByPlaceholderText("검색어를 입력하세요.");
    await user.type(input, "성경");
    fireEvent.submit(input.closest("form"));
    expect(navigateSpy).toHaveBeenCalledWith("/검색?q=%EC%84%B1%EA%B2%BD");
  });

  it("검색 아이콘을 눌러도 검색 결과 페이지로 이동한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    renderWithChurch(<MobileHome />, { withRouter: true });
    const user = userEvent.setup();
    const input = screen.getByPlaceholderText("검색어를 입력하세요.");
    await user.type(input, "주보");
    await user.click(screen.getByRole("button", { name: "검색" }));
    expect(navigateSpy).toHaveBeenCalledWith("/검색?q=%EC%A3%BC%EB%B3%B4");
  });
});
