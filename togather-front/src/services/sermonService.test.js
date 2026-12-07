vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import { describe, it, expect, beforeEach, vi } from "vite-plus/test";
import api from "@/services/api";
import {
  createSermon,
  updateSermon,
  deleteSermon,
  scheduleBroadcast,
  startBroadcast,
  endBroadcast,
  extractYoutubeVideoId,
  getLiveScreen,
  searchSermons,
  getSermonDetail,
} from "./sermonService";
describe("sermonService — 관리자 CRUD + 방송 (실 API 경로)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("createSermon은 POST /church/admin/sermons를 정확한 payload로 호출한다", async () => {
    const payload = { title: "새 설교", sermonDate: "2026-06-01" };
    api.post.mockResolvedValue({ data: { data: { id: "s10", ...payload } } });

    const result = await createSermon("1", payload);

    expect(api.post).toHaveBeenCalledWith("/church/admin/sermons", payload);
    expect(result).toEqual({ id: "s10", ...payload });
  });

  it("updateSermon은 PATCH /church/admin/sermons/{publicId}를 호출한다", async () => {
    const payload = { title: "수정된 제목" };
    api.patch.mockResolvedValue({ data: { data: { id: "s1", ...payload } } });

    const result = await updateSermon("1", "s1", payload);

    expect(api.patch).toHaveBeenCalledWith("/church/admin/sermons/s1", payload);
    expect(result).toEqual({ id: "s1", ...payload });
  });

  it("deleteSermon은 DELETE /church/admin/sermons/{publicId}를 호출한다", async () => {
    api.delete.mockResolvedValue({ data: null });

    await deleteSermon("1", "s1");

    expect(api.delete).toHaveBeenCalledWith("/church/admin/sermons/s1");
  });

  it("scheduleBroadcast는 POST /church/admin/broadcasts를 정확한 payload로 호출한다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, status: "BEFORE" } } });

    const result = await scheduleBroadcast("1", {
      sermonId: "s1",
      youtubeLiveUrl: "https://youtube.com/live/abc",
      scheduledStartAt: "2026-06-01T09:00:00Z",
    });

    expect(api.post).toHaveBeenCalledWith("/church/admin/broadcasts", {
      sermonId: "s1",
      youtubeLiveUrl: "https://youtube.com/live/abc",
      scheduledStartAt: "2026-06-01T09:00:00Z",
    });
    expect(result).toEqual({ id: 1, status: "BEFORE" });
  });

  it("startBroadcast는 POST /church/admin/broadcasts/{id}/start를 호출한다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, status: "LIVE" } } });

    const result = await startBroadcast("1", 1);

    expect(api.post).toHaveBeenCalledWith("/church/admin/broadcasts/1/start");
    expect(result).toEqual({ id: 1, status: "LIVE" });
  });

  it("endBroadcast는 POST /church/admin/broadcasts/{id}/end를 호출한다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: 1, status: "ENDED" } } });

    const result = await endBroadcast("1", 1);

    expect(api.post).toHaveBeenCalledWith("/church/admin/broadcasts/1/end");
    expect(result).toEqual({ id: 1, status: "ENDED" });
  });
});

describe("extractYoutubeVideoId", () => {
  it("watch URL에서 videoId를 추출한다", () => {
    expect(extractYoutubeVideoId("https://www.youtube.com/watch?v=dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("live URL에서 videoId를 추출한다", () => {
    expect(extractYoutubeVideoId("https://youtube.com/live/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("youtu.be 단축 URL에서 videoId를 추출한다", () => {
    expect(extractYoutubeVideoId("https://youtu.be/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("embed URL에서 videoId를 추출한다", () => {
    expect(extractYoutubeVideoId("https://www.youtube.com/embed/dQw4w9WgXcQ")).toBe("dQw4w9WgXcQ");
  });

  it("null/undefined는 null을 반환한다", () => {
    expect(extractYoutubeVideoId(null)).toBeNull();
    expect(extractYoutubeVideoId(undefined)).toBeNull();
  });

  it("매치되지 않는 URL은 null을 반환한다", () => {
    expect(extractYoutubeVideoId("https://example.com/video")).toBeNull();
  });
});

describe("getLiveScreen", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /church/sermons/live를 호출한다", async () => {
    const responseData = {
      state: "LIVE",
      youtubeLiveUrl: "https://youtube.com/live/abc",
      sermon: null,
      bulletinAvailable: true,
      recentSermons: [],
    };
    api.get.mockResolvedValue({ data: { data: responseData } });

    const result = await getLiveScreen("1");

    expect(api.get).toHaveBeenCalledWith("/church/sermons/live");
    expect(result).toEqual(responseData);
  });

  it("같은 채널을 거의 동시에 조회해도 유튜브 search 호출은 한 번만 나간다(쿼터 보호)", async () => {
    // search.list는 유닛당 비용이 비싸(100 units) — 데스크톱/모바일 버전이 같은 페이지에
    // 동시에 마운트되는 이 앱 구조상 중복 호출이 흔해, 캐시/공유 없인 쿼터가 금방 바닥난다.
    api.get.mockResolvedValue({
      data: {
        data: {
          state: "NONE",
          youtubeLiveUrl: null,
          sermon: null,
          bulletinAvailable: true,
          recentSermons: [],
        },
      },
    });
    vi.stubEnv("VITE_YOUTUBE_API_KEY", "test-key");
    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => ({
        items: [{ id: { videoId: "abc123" }, snippet: { title: "실시간 예배" } }],
      }),
    });
    vi.stubGlobal("fetch", fetchMock);

    const channelId = "UCtest-dedupe-channel-id";
    const [a, b] = await Promise.all([
      getLiveScreen("1", channelId),
      getLiveScreen("1", channelId),
    ]);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(a.state).toBe("LIVE");
    expect(a.youtubeLiveUrl).toBe("https://www.youtube.com/watch?v=abc123");
    expect(b).toEqual(a);

    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });
});

describe("searchSermons", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /church/sermons를 1-based→0-based 변환된 page로 호출한다", async () => {
    api.get.mockResolvedValue({
      data: { data: { content: [], pageInfo: { page: 1, size: 12, totalElements: 0, totalPages: 0 } } },
    });

    await searchSermons("1", { keyword: "은혜", worshipType: "주일 1부", page: 2, size: 12 });

    expect(api.get).toHaveBeenCalledWith("/church/sermons", {
      params: { keyword: "은혜", worshipType: "주일 1부", page: 1, size: 12 },
    });
  });
});

describe("getSermonDetail", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /church/sermons/{publicId}를 호출한다", async () => {
    const sermon = { id: "s1", title: "부활의 능력" };
    api.get.mockResolvedValue({ data: { data: sermon } });

    const result = await getSermonDetail("1", "s1");

    expect(api.get).toHaveBeenCalledWith("/church/sermons/s1");
    expect(result).toEqual(sermon);
  });
});
