import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import defaultConfig from "@/config/church.config";
import MissionNewsManage from "./MissionNewsManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const CHURCH = {
  ...defaultConfig,
  staff: {
    ...defaultConfig.staff,
    missionaries: [{ name: "김선교 선교사" }, { name: "이복음 선교사" }],
  },
};

describe("MissionNewsManage", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  // jsdom의 navigator.clipboard는 getter만 있는 접근자 프로퍼티라 Object.assign으로는 덮어쓸 수
  // 없다 — configurable: true인 값 프로퍼티로 재정의한다. userEvent.setup()이 내부적으로
  // navigator.clipboard를 자체 스텁으로 덮어쓰므로, 반드시 setup() 호출 "다음"에 재정의해야 한다
  // (beforeEach에서 먼저 정의하면 setup()이 덮어써 버려 복사 호출이 잡히지 않는다).
  function stubClipboard() {
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      writable: true,
      configurable: true,
    });
    return writeText;
  }

  it("파송 선교사마다 제출 링크 발급 버튼이 뜨고, 승인 대기가 없으면 빈 상태 문구를 보여준다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    renderWithChurch(<MissionNewsManage />, { church: CHURCH });

    expect(screen.getByText("김선교 선교사")).toBeInTheDocument();
    expect(screen.getByText("이복음 선교사")).toBeInTheDocument();
    expect(
      await screen.findByText("승인 대기 중인 선교 보고가 없습니다."),
    ).toBeInTheDocument();
  });

  it("링크 발급을 누르면 토큰 URL이 보이고, 복사 버튼으로 클립보드에 복사한다", async () => {
    api.get.mockResolvedValue({ data: { data: [] } });
    api.post.mockResolvedValue({
      data: { data: { token: "tok-1", missionaryName: "김선교 선교사", expiresAt: "2026-12-19" } },
    });
    const user = userEvent.setup();
    const writeText = stubClipboard();
    renderWithChurch(<MissionNewsManage />, { church: CHURCH });

    const issueButtons = await screen.findAllByRole("button", { name: "제출 링크 발급" });
    await user.click(issueButtons[0]);

    const urlInput = await screen.findByDisplayValue(/\/선교보고제출\?token=tok-1/);
    expect(urlInput).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "복사" }));
    await waitFor(() =>
      expect(writeText).toHaveBeenCalledWith(expect.stringContaining("/선교보고제출?token=tok-1")),
    );
  });

  it("승인 대기 목록에 제목/작성자/사진이 보이고, 승인을 누르면 승인 API를 호출한다", async () => {
    const pending = [
      {
        id: "a1",
        title: "현지 소식",
        author: "김선교 선교사",
        date: "2026-12-12",
        body: "현지 이야기입니다",
        imageUrls: ["https://cdn.test/a.jpg"],
      },
    ];
    api.get.mockResolvedValue({ data: { data: pending } });
    api.patch.mockResolvedValue({ data: { data: { id: "a1", status: "PUBLISHED" } } });
    const user = userEvent.setup();
    const { container } = renderWithChurch(<MissionNewsManage />, { church: CHURCH });

    expect(await screen.findByText("현지 소식")).toBeInTheDocument();
    // alt=""(장식용) 이미지는 접근성 트리에서 role="presentation"으로 빠져 역할 조회로 못 찾으므로
    // querySelector로 직접 확인한다.
    expect(container.querySelector("img")).toHaveAttribute("src", "https://cdn.test/a.jpg");

    await user.click(screen.getByRole("button", { name: "승인" }));

    await waitFor(() => expect(api.patch).toHaveBeenCalledWith("/church/admin/notices/a1/approve"));
  });

  it("반려를 누르면 삭제 API를 호출한다", async () => {
    api.get.mockResolvedValue({
      data: { data: [{ id: "a1", title: "현지 소식", author: "김선교 선교사", date: "2026-12-12" }] },
    });
    api.delete.mockResolvedValue({ data: null });
    const user = userEvent.setup();
    renderWithChurch(<MissionNewsManage />, { church: CHURCH });

    await user.click(await screen.findByRole("button", { name: "반려" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/church/admin/notices/a1"));
  });
});
