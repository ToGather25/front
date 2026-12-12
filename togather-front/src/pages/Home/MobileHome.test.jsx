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

  it("이번 주 말씀 섹션에서 유튜브 최신 영상(백엔드가 내려주는 값)의 설명 첫 줄을 성구로 보여준다", async () => {
    // getBroadcastRecentSermons/getBroadcastLive는 백엔드가 서버에서 유튜브를 조회해
    // 내려주는 값이라(ChurchBroadcastController), 프론트 테스트는 그냥 api.get만 모킹하면
    // 된다 — 채널ID/VITE_YOUTUBE_API_KEY/window.fetch 모킹이 전혀 필요 없다.
    api.get.mockImplementation((url) => {
      if (url.includes("/church/broadcast/sermons")) {
        return Promise.resolve({
          data: {
            data: [
              {
                videoId: "v1",
                title: "부활의 능력",
                date: "2026.07.12",
                thumbnailUrl: null,
                description: "로마서 9:15\n기타 설명",
              },
            ],
          },
        });
      }
      if (url.includes("/church/broadcast/live")) {
        return Promise.resolve({ data: { data: { live: false, videoId: null, title: null, fallbackUrl: null } } });
      }
      return Promise.resolve({ data: { data: [] } });
    });
    renderWithChurch(<MobileHome />, { withRouter: true });
    expect(await screen.findByText("이번 주 말씀")).toBeInTheDocument();
    expect(await screen.findByText(/로마서 9:15/)).toBeInTheDocument();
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
