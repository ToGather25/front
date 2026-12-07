import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { screen } from "@testing-library/react";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import MobileHome from "./MobileHome";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

// getRecentSermons는 channelId가 "UC"로 시작해야 유튜브 호출을 진행한다(sermonService.js) —
// 기본 church.config.js는 테넌트별 실제 값이 비어 있으므로(채널 미설정) 테스트 전용 채널 ID를 넣어준다.
const TEST_CHURCH = {
  ...churchConfig,
  social: { ...churchConfig.social, youtubeChannelId: "UCTESTCHANNEL000000000" },
};

describe("MobileHome — 모바일 홈", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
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
      if (url.includes("/church/sermons")) {
        return Promise.resolve({ data: { data: { content: [], pageInfo: {} } } });
      }
      if (url.includes("/gallery")) return Promise.resolve({ data: { data: [] } });
      return Promise.resolve({ data: { data: [] } });
    });
    renderWithChurch(<MobileHome />, { withRouter: true });

    expect(await screen.findByText("공지 알림")).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith(expect.stringContaining("/notices"), {
      params: { limit: 10 },
    });
  });

  it("이번 주말씀 섹션에서 유튜브 최신 영상의 설명 첫 줄을 성구로 보여준다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("/gallery")) return Promise.resolve({ data: { data: [] } });
      return Promise.resolve({ data: { data: [] } });
    });
    vi.stubEnv("VITE_YOUTUBE_API_KEY", "test-key");
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue({
        ok: true,
        json: async () => ({
          items: [
            {
              snippet: {
                resourceId: { videoId: "v1" },
                title: "부활의 능력",
                publishedAt: "2026-07-12T00:00:00Z",
                thumbnails: {},
                description: "로마서 9:15\n기타 설명",
              },
            },
          ],
        }),
      }),
    );
    renderWithChurch(<MobileHome />, { withRouter: true, church: TEST_CHURCH });
    expect(await screen.findByText("이번 주말씀")).toBeInTheDocument();
    // 출처 라인(`{sermon.scripture}`)은 최신 영상이 ThisWeekMessageSection까지
    // 전달됐을 때만 렌더링된다 — 목업/빈 상태로 폴백하면 "아직 준비된 말씀이 없습니다"만
    // 보이고 이 텍스트는 나오지 않는다.
    expect(await screen.findByText(/로마서 9:15/)).toBeInTheDocument();
  });
});
