import { describe, it, expect, vi, beforeEach } from "vite-plus/test";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn() },
  isDummy: () => false,
}));

import api from "@/services/api";
import {
  issueMissionReportInvite,
  getPendingMissionReports,
  approveMissionReport,
  getMissionReportInvite,
  submitMissionReport,
} from "./missionReportService";

describe("missionReportService — 실 API 경로", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("issueMissionReportInvite는 POST /church/admin/mission-report-invites를 호출한다", async () => {
    api.post.mockResolvedValue({
      data: { data: { token: "tok-1", missionaryName: "김선교 선교사", expiresAt: "2026-12-19" } },
    });

    const result = await issueMissionReportInvite("1", "김선교 선교사");

    expect(api.post).toHaveBeenCalledWith("/church/admin/mission-report-invites", {
      missionaryName: "김선교 선교사",
    });
    expect(result).toEqual({ token: "tok-1", missionaryName: "김선교 선교사", expiresAt: "2026-12-19" });
  });

  it("getPendingMissionReports는 boardType=MISSION_NEWS&status=PENDING으로 GET /church/admin/notices를 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: [{ id: "a1" }] } });

    const result = await getPendingMissionReports();

    expect(api.get).toHaveBeenCalledWith("/church/admin/notices", {
      params: { boardType: "MISSION_NEWS", status: "PENDING", limit: 50 },
    });
    expect(result).toEqual([{ id: "a1" }]);
  });

  it("approveMissionReport는 PATCH /church/admin/notices/{publicId}/approve를 호출한다", async () => {
    api.patch.mockResolvedValue({ data: { data: { id: "a1", status: "PUBLISHED" } } });

    await approveMissionReport("1", "a1");

    expect(api.patch).toHaveBeenCalledWith("/church/admin/notices/a1/approve");
  });

  it("getMissionReportInvite는 GET /churches/{churchId}/mission-report-invites/{token}을 호출한다", async () => {
    api.get.mockResolvedValue({ data: { data: { missionaryName: "김선교 선교사" } } });

    const result = await getMissionReportInvite("1", "tok-1");

    expect(api.get).toHaveBeenCalledWith("/churches/1/mission-report-invites/tok-1");
    expect(result).toEqual({ missionaryName: "김선교 선교사" });
  });

  it("submitMissionReport는 title/content/images를 multipart로 POST한다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: "a1" } } });
    const file = new File(["x"], "photo.jpg", { type: "image/jpeg" });

    await submitMissionReport("1", "tok-1", { title: "제목", content: "내용", images: [file] });

    expect(api.post).toHaveBeenCalledWith(
      "/churches/1/mission-report-invites/tok-1/submissions",
      expect.any(FormData),
      { headers: { "Content-Type": "multipart/form-data" }, timeout: 60_000 },
    );
    const formData = api.post.mock.calls[0][1];
    expect(formData.get("title")).toBe("제목");
    expect(formData.get("content")).toBe("내용");
    expect(formData.getAll("images")).toHaveLength(1);
  });
});
