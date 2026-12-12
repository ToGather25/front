import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MissionReportSubmit from "./MissionReportSubmit";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import api from "@/services/api";

describe("MissionReportSubmit — 공개 선교 보고 제출 페이지", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("유효한 토큰이면 선교사 이름과 함께 작성 폼을 보여준다", async () => {
    api.get.mockResolvedValue({ data: { data: { missionaryName: "김선교 선교사" } } });
    renderWithChurch(<MissionReportSubmit />, {
      initialEntries: ["/선교보고제출?token=tok-1"],
      withRouter: true,
    });

    expect(await screen.findByText(/김선교 선교사님/)).toBeInTheDocument();
    expect(screen.getByLabelText("제목")).toBeInTheDocument();
    expect(screen.getByLabelText("내용")).toBeInTheDocument();
  });

  it("유효하지 않은 토큰이면 안내 문구만 보여주고 폼은 없다", async () => {
    api.get.mockRejectedValue(new Error("invalid"));
    renderWithChurch(<MissionReportSubmit />, {
      initialEntries: ["/선교보고제출?token=bad-token"],
      withRouter: true,
    });

    expect(await screen.findByText("유효하지 않은 링크입니다")).toBeInTheDocument();
    expect(screen.queryByLabelText("제목")).not.toBeInTheDocument();
  });

  it("제출하면 완료 화면으로 바뀌고 title/content/images를 보낸다", async () => {
    api.get.mockResolvedValue({ data: { data: { missionaryName: "김선교 선교사" } } });
    api.post.mockResolvedValue({ data: { data: { id: "a1" } } });
    const user = userEvent.setup();
    renderWithChurch(<MissionReportSubmit />, {
      initialEntries: ["/선교보고제출?token=tok-1"],
      withRouter: true,
    });

    await user.type(await screen.findByLabelText("제목"), "현지 소식");
    await user.type(screen.getByLabelText("내용"), "이번 달 사역 이야기입니다");
    await user.click(screen.getByRole("button", { name: "제출하기" }));

    await waitFor(() => expect(api.post).toHaveBeenCalled());
    const [url, formData] = api.post.mock.calls[0];
    expect(url).toBe("/churches/1/mission-report-invites/tok-1/submissions");
    expect(formData.get("title")).toBe("현지 소식");
    expect(formData.get("content")).toBe("이번 달 사역 이야기입니다");

    expect(await screen.findByText("제출 완료")).toBeInTheDocument();
  });
});
