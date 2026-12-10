import { describe, it, expect, vi, beforeEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  isDummy: () => false,
}));

import api from "@/services/api";
import { searchAll } from "./searchService";

describe("searchAll — 통합 검색", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("검색어가 비어 있으면 API를 호출하지 않고 빈 배열을 반환한다", async () => {
    const result = await searchAll("1", "   ");
    expect(result).toEqual([]);
    expect(api.get).not.toHaveBeenCalled();
  });

  it("공지(3개 게시판)/설교/행사 검색을 병렬로 호출해 하나의 목록으로 합친다", async () => {
    api.get.mockImplementation((url, config) => {
      if (url === "/churches/1/notices") {
        const { boardType } = config.params;
        if (boardType === "ANNOUNCEMENT") {
          return Promise.resolve({
            data: { data: [{ title: "수련회 공지", body: "내용", date: "2026-08-01" }], total: 1 },
          });
        }
        return Promise.resolve({ data: { data: [], total: 0 } });
      }
      if (url === "/church/sermons") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                {
                  title: "수련회 설교",
                  scripture: "로마서 8장",
                  preacher: "김목사",
                  sermonDate: "2026-08-02",
                  videoId: "v1",
                },
              ],
              pageInfo: {},
            },
          },
        });
      }
      if (url === "/churches/1/events") {
        return Promise.resolve({
          data: {
            data: [
              {
                id: 10,
                title: "여름 수련회",
                location: "본당",
                date: "2026-08-03",
                createdAt: "2026-07-01T00:00:00",
              },
            ],
          },
        });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });

    const result = await searchAll("1", "수련회");

    expect(result).toContainEqual({
      type: "sermon",
      title: "수련회 설교",
      snippet: "로마서 8장 · 김목사",
      date: "2026-08-02",
      to: "/말씀/설교/v1",
    });
    expect(result).toContainEqual({
      type: "event",
      title: "여름 수련회",
      snippet: "본당",
      date: "2026-08-03",
      to: "/교회행사/10",
    });
    expect(result).toContainEqual({
      type: "notice",
      title: "수련회 공지",
      snippet: "내용",
      date: "2026-08-01",
      to: "/공지사항",
    });
  });

  it("한 도메인 조회가 실패해도 나머지 결과는 반환한다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/sermons") return Promise.reject(new Error("network error"));
      if (url === "/churches/1/events") {
        return Promise.resolve({
          data: { data: [{ id: 1, title: "행사", date: "2026-08-01", createdAt: "2026-07-01T00:00:00" }] },
        });
      }
      return Promise.resolve({ data: { data: [], total: 0 } });
    });

    const result = await searchAll("1", "행사");

    expect(result).toEqual([
      { type: "event", title: "행사", snippet: null, date: "2026-08-01", to: "/교회행사/1" },
    ]);
  });
});
