import { describe, it, expect, vi, beforeEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  isDummy: () => false,
}));

import api from "@/services/api";
import { searchSite } from "./searchService";

describe("searchSite — 통합 검색", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("GET /church/search를 q/page/size와 함께 호출하고 content·pageInfo를 그대로 돌려준다", async () => {
    const page = {
      content: [{ id: "sermon:1", type: "SERMON", title: "믿음으로", snippet: "로마서 8장", url: "/말씀/설교/v1" }],
      pageInfo: { page: 0, size: 20, totalElements: 1, totalPages: 1, hasNext: false, hasPrevious: false },
    };
    api.get.mockResolvedValue({ data: { data: page } });

    const result = await searchSite("예배", { page: 0, size: 20 });

    expect(api.get).toHaveBeenCalledWith("/church/search", {
      params: { q: "예배", type: undefined, page: 0, size: 20 },
    });
    expect(result).toEqual(page);
  });

  it("검색어 앞뒤 공백을 제거해서 보낸다", async () => {
    api.get.mockResolvedValue({ data: { data: { content: [], pageInfo: {} } } });

    await searchSite("  예배  ");

    expect(api.get).toHaveBeenCalledWith(
      "/church/search",
      expect.objectContaining({ params: expect.objectContaining({ q: "예배" }) }),
    );
  });

  it("type을 넘기면 그대로 쿼리에 포함한다", async () => {
    api.get.mockResolvedValue({ data: { data: { content: [], pageInfo: {} } } });

    await searchSite("주보", { type: "JUBO" });

    expect(api.get).toHaveBeenCalledWith(
      "/church/search",
      expect.objectContaining({ params: expect.objectContaining({ type: "JUBO" }) }),
    );
  });
});
