import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import MobileHome from "./MobileHome";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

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

  it("이번 주말씀 섹션에서 유튜브 최신 영상(백엔드가 내려주는 값)의 설명 첫 줄을 성구로 보여준다", async () => {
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
    expect(await screen.findByText("이번 주말씀")).toBeInTheDocument();
    expect(await screen.findByText(/로마서 9:15/)).toBeInTheDocument();
  });
});
