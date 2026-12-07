vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { describe, it, expect, beforeEach, afterEach, vi } from "vite-plus/test";
import { screen, fireEvent, waitFor } from "@testing-library/react";
import { Routes, Route } from "react-router";
import api from "@/services/api";
import { renderWithChurch } from "@/test/renderWithChurch";
import churchConfig from "@/config/church.config";
import WordSermon from "./WordSermon";

// 모바일 리스트/데스크톱 그리드가 둘 다(CSS로만 숨겨진 채) DOM에 함께 렌더되므로
// 제목 텍스트는 항상 두 번 나온다 — AllBy로 찾는다.
function youtubeItem(videoId, title, publishedAt = "2026-05-25T00:00:00Z") {
  return { snippet: { resourceId: { videoId }, title, publishedAt, thumbnails: {}, description: "" } };
}

function mockRecentSermons(items) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items }) }),
  );
}

const SERMONS = [youtubeItem("v1", "부활의 능력"), youtubeItem("v2", "성령으로 충만하라")];

// getRecentSermons는 channelId가 "UC"로 시작해야 유튜브 호출을 진행한다(sermonService.js) —
// 기본 church.config.js는 테넌트별 실제 값이 비어 있으므로(채널 미설정) 테스트 전용 채널 ID를 넣어준다.
// renderWithChurch의 church override는 defaultConfig와 병합되지 않고 그대로 대체되므로
// (ChurchContext.jsx의 initialChurch 참고) worshipSchedule 등 다른 필드도 함께 넘긴다.
const TEST_CHURCH = {
  ...churchConfig,
  social: { ...churchConfig.social, youtubeChannelId: "UCTESTCHANNEL000000000" },
};

describe("WordSermon — 예배 목록(유튜브 최근 업로드)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: { content: [], pageInfo: { totalPages: 0 } } } });
    // VITE_YOUTUBE_API_KEY는 .env(git에 커밋되지 않음)에만 있어 CI에는 없다 — 키가
    // 없으면 getRecentSermons가 fetch를 호출하기 전에 빈 배열을 바로 반환해버려서
    // 아래 fetch 모킹이 전혀 쓰이지 않는다. 테스트용 키를 명시적으로 넣어준다.
    vi.stubEnv("VITE_YOUTUBE_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("조회된 설교 목록이 카드로 렌더된다", async () => {
    mockRecentSermons(SERMONS);
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교"], church: TEST_CHURCH });

    expect((await screen.findAllByText("부활의 능력")).length).toBeGreaterThan(0);
    expect(screen.getAllByText("성령으로 충만하라").length).toBeGreaterThan(0);
  });

  it("검색어를 입력하고 제출하면 제목으로 클라이언트에서 필터링한다", async () => {
    mockRecentSermons(SERMONS);
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교"], church: TEST_CHURCH });
    await screen.findAllByText("부활의 능력");

    const input = screen.getByPlaceholderText("설교 제목 검색");
    fireEvent.change(input, { target: { value: "부활" } });
    fireEvent.submit(input.closest("form"));

    expect(screen.getAllByText("부활의 능력").length).toBeGreaterThan(0);
    expect(screen.queryByText("성령으로 충만하라")).not.toBeInTheDocument();
  });

  it("예배구분 필터를 선택하면 worshipType 파라미터로 서버에 날짜 매칭을 조회한다", async () => {
    mockRecentSermons(SERMONS);
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교"], church: TEST_CHURCH });
    await screen.findAllByText("부활의 능력");

    fireEvent.change(screen.getByRole("combobox"), { target: { value: "수요 예배" } });

    await waitFor(() =>
      expect(api.get).toHaveBeenLastCalledWith(
        "/church/sermons",
        expect.objectContaining({ params: expect.objectContaining({ worshipType: "수요 예배" }) }),
      ),
    );
  });

  it("설교 카드를 클릭하면 상세 페이지로 라우팅 이동한다", async () => {
    mockRecentSermons(SERMONS);
    renderWithChurch(
      <Routes>
        <Route path="/말씀/설교" element={<WordSermon />} />
        <Route path="/말씀/설교/:id" element={<div>상세 페이지 진입 확인용 마커</div>} />
      </Routes>,
      { initialEntries: ["/말씀/설교"], church: TEST_CHURCH },
    );
    const [card] = await screen.findAllByText("부활의 능력");
    fireEvent.click(card.closest("button"));

    expect(screen.getByText("상세 페이지 진입 확인용 마커")).toBeInTheDocument();
  });

  it("페이지네이션은 목록 개수를 기준으로 렌더된다", async () => {
    const many = Array.from({ length: 25 }, (_, i) => youtubeItem(`v${i}`, `설교 ${i}`));
    mockRecentSermons(many);
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교"], church: TEST_CHURCH });
    await screen.findAllByText("설교 0");

    expect(screen.getByRole("button", { name: "2" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "3" })).toBeInTheDocument();
  });

  it("조회 실패 시 안내 문구를 보여준다(재시도 버튼 없음)", async () => {
    vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: false }));
    renderWithChurch(<WordSermon />, { initialEntries: ["/말씀/설교"], church: TEST_CHURCH });

    expect(await screen.findByText("데이터를 불러오지 못했습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });
});
