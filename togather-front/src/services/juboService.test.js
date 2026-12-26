import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
  isDummy: () => false,
}));

import api from "@/services/api";
import {
  getJuboInfo,
  getWorshipServices,
  getWorshipOrder,
  getVolunteer,
  getOffering,
  getSupport,
  getDistricts,
  getMinisters,
  getCover,
  getNews,
  getPrayerTopics,
  getSermonNote,
  createJuboIssue,
  updateJuboSection,
  publishJubo,
  getCurrentWeekJubo,
} from "./juboService";

describe("juboService — 실 API 경로", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("getJuboInfo는 GET /churches/{churchId}/jubo/current를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: { issueNo: "제10-7", date: "2026년 2월 15일" } } });
    const result = await getJuboInfo("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/current");
    expect(result).toEqual({ issueNo: "제10-7", date: "2026년 2월 15일" });
  });

  it("getWorshipServices는 GET .../worship-services를 호출하고 레이블 문자열을 {label,time}으로 감싼다", async () => {
    api.get.mockResolvedValue({ data: { data: ["주일 오전예배"] } });
    const result = await getWorshipServices("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/worship-services");
    expect(result).toEqual([{ label: "주일 오전예배", time: "" }]);
  });

  it("getWorshipOrder는 serviceType 없이 GET .../worship-order를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: { "주일 오전예배": [] } } });
    await getWorshipOrder("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/worship-order");
  });

  it("getVolunteer는 GET .../volunteer를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getVolunteer("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/volunteer");
  });

  it("getOffering는 GET .../offering을 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getOffering("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/offering");
  });

  it("getSupport는 GET .../support를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getSupport("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/support");
  });

  it("getDistricts는 GET .../districts를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getDistricts("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/districts");
  });

  it("getMinisters는 GET .../ministers를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getMinisters("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/ministers");
  });

  it("getCover는 GET .../cover를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: { photos: {} } } });
    await getCover("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/cover");
  });

  it("getNews는 GET .../news를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getNews("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/news");
  });

  it("getPrayerTopics는 GET .../prayer-topics를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    await getPrayerTopics("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/prayer-topics");
  });

  it("getSermonNote는 GET .../sermon-note를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: {} } });
    await getSermonNote("church-1");
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/sermon-note");
  });

  it("createJuboIssue는 POST /church/admin/jubo를 호출한다", async () => {
    api.post.mockResolvedValue({
      data: { data: { id: 1, issueNo: "제10-8", juboDate: "2026-06-01", published: false } },
    });
    const result = await createJuboIssue("church-1", { issueNo: "제10-8", juboDate: "2026-06-01" });
    expect(api.post).toHaveBeenCalledWith("/church/admin/jubo", {
      issueNo: "제10-8",
      juboDate: "2026-06-01",
    });
    expect(result).toEqual({ id: 1, issueNo: "제10-8", juboDate: "2026-06-01", published: false });
  });

  it("updateJuboSection은 PUT /church/admin/jubo/{juboId}/sections/{type}을 호출한다", async () => {
    api.put.mockResolvedValue({ data: null });
    await updateJuboSection("church-1", 1, "VOLUNTEER", [{ role: "대표기도" }]);
    expect(api.put).toHaveBeenCalledWith("/church/admin/jubo/1/sections/VOLUNTEER", [
      { role: "대표기도" },
    ]);
  });

  it("publishJubo는 POST /church/admin/jubo/{juboId}/publish를 호출한다", async () => {
    api.post.mockResolvedValue({
      data: { data: { id: 1, issueNo: "제10-8", juboDate: "2026-06-01", published: true } },
    });
    const result = await publishJubo("church-1", 1);
    expect(api.post).toHaveBeenCalledWith("/church/admin/jubo/1/publish");
    expect(result.published).toBe(true);
  });
});

describe("getCurrentWeekJubo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 29)); // 화요일, 그 주는 12/27~01/02
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("발행 목록 중 이번 주(일~토) 날짜의 호를 찾아 섹션까지 가져온다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/churches/church-1/jubo") {
        return Promise.resolve({
          data: {
            data: [
              { id: 2, issueNo: "제10-9", juboDate: "2026-12-28" },
              { id: 1, issueNo: "제10-8", juboDate: "2026-12-21" },
            ],
          },
        });
      }
      if (url === "/churches/church-1/jubo/current") {
        return Promise.resolve({ data: { data: { issueNo: "제10-9" } } });
      }
      if (url === "/churches/church-1/jubo/2") {
        return Promise.resolve({
          data: { data: { id: 2, issueNo: "제10-9", juboDate: "2026-12-28", sections: {} } },
        });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });

    const result = await getCurrentWeekJubo("church-1");
    expect(result.id).toBe(2);
    expect(api.get).toHaveBeenCalledWith("/churches/church-1/jubo/2");
  });

  it("발행된 호가 있어도 이번 주 날짜가 아니면 null을 반환하고 상세는 조회하지 않는다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/churches/church-1/jubo") {
        return Promise.resolve({
          data: { data: [{ id: 1, issueNo: "제10-8", juboDate: "2026-12-21" }] },
        });
      }
      if (url === "/churches/church-1/jubo/current") {
        return Promise.resolve({ data: { data: { issueNo: "제10-8" } } });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });

    const result = await getCurrentWeekJubo("church-1");
    expect(result).toBeNull();
    expect(api.get).not.toHaveBeenCalledWith("/churches/church-1/jubo/1");
  });
});
