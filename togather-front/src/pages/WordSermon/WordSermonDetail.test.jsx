import { describe, it, expect, beforeEach, afterEach, vi } from "vite-plus/test";
import { screen, fireEvent } from "@testing-library/react";
import { Routes, Route } from "react-router";
import { renderWithChurch } from "@/test/renderWithChurch";
import WordSermonDetail from "./WordSermonDetail";

// 상세 전용 조회 API가 없어, 유튜브 채널 최근 업로드 목록(getRecentSermons) 안에서
// 같은 videoId를 찾는 방식이다 — 그래서 모든 설교는 항상 youtubeVideoId를 갖는다.
function youtubeItem(videoId, title, publishedAt = "2026-05-25T00:00:00Z") {
  return { snippet: { resourceId: { videoId }, title, publishedAt, thumbnails: {}, description: "" } };
}

function mockRecentSermons(items) {
  vi.stubGlobal(
    "fetch",
    vi.fn().mockResolvedValue({ ok: true, json: async () => ({ items }) }),
  );
}

const SERMONS = [youtubeItem("v1", "부활의 능력"), youtubeItem("v2", "참된 예배")];

// getRecentSermons는 channelId가 "UC"로 시작해야 유튜브 호출을 진행한다(sermonService.js) —
// 기본 church.config.js는 테넌트별 실제 값이 비어 있으므로(채널 미설정) 테스트 전용 채널 ID를 넣어준다.
const TEST_CHURCH = { social: { youtubeChannelId: "UCTESTCHANNEL000000000" } };

function renderDetail(id) {
  return renderWithChurch(
    <Routes>
      <Route path="/말씀/설교/:id" element={<WordSermonDetail />} />
    </Routes>,
    { initialEntries: [`/말씀/설교/${id}`], church: TEST_CHURCH },
  );
}

describe("WordSermonDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    // VITE_YOUTUBE_API_KEY는 .env(git에 커밋되지 않음)에만 있어 CI에는 없다 — 키가
    // 없으면 getRecentSermons가 fetch를 호출하기 전에 빈 배열을 바로 반환해버려서
    // 아래 fetch 모킹이 전혀 쓰이지 않는다. 테스트용 키를 명시적으로 넣어준다.
    vi.stubEnv("VITE_YOUTUBE_API_KEY", "test-key");
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.unstubAllEnvs();
  });

  it("videoId에 해당하는 설교의 제목/날짜를 보여준다", async () => {
    mockRecentSermons(SERMONS);
    renderDetail("v2");

    expect(await screen.findByText("참된 예배")).toBeInTheDocument();
    expect(screen.getByText("2026.05.25")).toBeInTheDocument();
  });

  it("설교를 찾을 수 없으면 안내 문구와 목록으로 돌아가기 버튼을 보여준다", async () => {
    mockRecentSermons(SERMONS);
    renderDetail("존재하지-않는-id");

    expect(await screen.findByText("설교를 찾을 수 없습니다.")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "목록으로 돌아가기" })).toBeInTheDocument();
  });

  it("재생 버튼을 클릭하면 embed iframe으로 재생된다", async () => {
    mockRecentSermons(SERMONS);
    renderDetail("v2");
    await screen.findByText("참된 예배");

    fireEvent.click(screen.getByRole("button", { name: "영상 재생" }));

    expect(
      document.querySelector('iframe[src="https://www.youtube.com/embed/v2?autoplay=1"]'),
    ).toBeInTheDocument();
  });

  it("목록 조회가 실패하면 안내 문구를 보여준다", async () => {
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(new Error("network error")));
    renderDetail("v2");

    expect(await screen.findByText("설교를 찾을 수 없습니다.")).toBeInTheDocument();
  });
});
