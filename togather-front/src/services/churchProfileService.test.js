import { describe, it, expect, vi, beforeEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
  isDummy: () => false,
}));

vi.mock("@/contexts/ChurchContext", () => ({
  patchChurchCache: vi.fn(),
}));

import api from "@/services/api";
import { patchChurchCache } from "@/contexts/ChurchContext";
import defaultConfig from "@/config/church.config";
import { getChurchProfile, updateChurchProfile } from "./churchProfileService";

describe("churchProfileService — 실 API 경로", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getChurchProfile은 GET /church/profile을 호출한다", async () => {
    api.get.mockResolvedValue({
      data: { data: { representativeImageUrl: "https://example.com/a.jpg", slogan: "환영합니다" } },
    });

    const result = await getChurchProfile("church-1");

    expect(api.get).toHaveBeenCalledWith("/church/profile");
    expect(result).toEqual({
      representativeImageUrl: "https://example.com/a.jpg",
      slogan: "환영합니다",
    });
  });

  it("updateChurchProfile은 PATCH /church/admin/profile을 정확한 payload로 호출한다", async () => {
    const payload = { offeringNote: "안내 문구", websiteUrl: "https://example.com" };
    api.patch.mockResolvedValue({ data: { data: payload } });

    const result = await updateChurchProfile("church-1", payload);

    expect(api.patch).toHaveBeenCalledWith("/church/admin/profile", payload);
    expect(result).toEqual(payload);
  });

  it("슬로건을 저장하면 mainBanner.title도 그 값으로 patch한다(관리자 메인페이지 관리 '슬로건'이 홈 배너 큰 타이틀)", async () => {
    const payload = { slogan: "함께 걸어가는 믿음의 공동체" };
    api.patch.mockResolvedValue({ data: { data: payload } });

    await updateChurchProfile("church-1", payload);

    const call = patchChurchCache.mock.calls.find(([key]) => key === "mainBanner");
    expect(call).toBeTruthy();
    expect(call[1]({ title: "이전 타이틀", subtitle: "부제" })).toEqual({
      title: "함께 걸어가는 믿음의 공동체",
      subtitle: "부제",
    });
  });

  it("슬로건을 비우고 저장하면 mainBanner.title을 기본 문구로 되돌린다", async () => {
    const payload = { slogan: null };
    api.patch.mockResolvedValue({ data: { data: payload } });

    await updateChurchProfile("church-1", payload);

    const call = patchChurchCache.mock.calls.find(([key]) => key === "mainBanner");
    expect(call[1]({ title: "이전 타이틀" }).title).toBe(defaultConfig.mainBanner.title);
  });
});
