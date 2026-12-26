import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import NoticesManage from "./NoticesManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const NOTICE = {
  id: 1,
  type: "공지",
  featured: true,
  title: "기존 공지",
  body: "기존 내용",
  date: "2026-08-01",
  author: "사무실",
};

describe("NoticesManage — 관리자 CRUD", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: [NOTICE] } });
  });

  it("목록을 불러와 렌더링하고 조회 컬럼은 표시하지 않는다", async () => {
    renderWithChurch(<NoticesManage />);
    const table = within(await screen.findByTestId("notices-desktop-table"));
    expect(table.getByText("기존 공지")).toBeInTheDocument();
    expect(screen.queryByText("조회")).not.toBeInTheDocument();
  });

  it("공지 등록 시 createNotice(POST)를 호출하고 목록을 다시 불러온다", async () => {
    api.post.mockResolvedValue({
      data: { data: { noticeId: 2, title: "새 공지", content: "새 내용", createdAt: "2026-08-14" } },
    });
    const user = userEvent.setup();
    renderWithChurch(<NoticesManage />);
    await screen.findByTestId("notices-desktop-table");

    await user.click(screen.getByRole("button", { name: "공지 등록" }));
    await user.type(screen.getByPlaceholderText("공지 제목"), "새 공지");
    await user.type(screen.getByPlaceholderText("공지 내용을 입력하세요"), "새 내용");
    await user.click(screen.getByRole("button", { name: "등록" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/church/admin/notices",
        expect.objectContaining({ title: "새 공지", content: "새 내용", featured: false }),
      ),
    );
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  });

  it("상단고정을 체크하지 않은 기존 공지를 수정할 때 체크하면 featured:true로 저장된다", async () => {
    api.get.mockResolvedValue({ data: { data: [{ ...NOTICE, featured: false }] } });
    api.patch.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<NoticesManage />);
    const table = within(await screen.findByTestId("notices-desktop-table"));

    await user.click(table.getByRole("button", { name: "수정" }));
    expect(screen.getByRole("checkbox", { name: "상단 고정" })).not.toBeChecked();

    await user.click(screen.getByRole("checkbox", { name: "상단 고정" }));
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "/church/admin/notices/1",
        expect.objectContaining({ featured: true }),
      ),
    );
  });

  it("수정 모달에서는 구분/작성자가 읽기전용으로 표시되지만 상단고정은 체크박스로 수정 가능하다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<NoticesManage />);
    const table = within(await screen.findByTestId("notices-desktop-table"));

    await user.click(table.getByRole("button", { name: "수정" }));

    expect(screen.getAllByText("공지 수정").length).toBeGreaterThan(0);
    expect(screen.queryByRole("combobox")).not.toBeInTheDocument();
    expect(screen.queryByPlaceholderText("작성자")).not.toBeInTheDocument();
    expect(screen.getByPlaceholderText("공지 제목")).toBeInTheDocument();
    expect(screen.getByRole("checkbox", { name: "상단 고정" })).toBeChecked();
  });

  it("수정 모달에서 상단고정 체크를 해제하고 저장하면 updateNotice가 featured:false로 호출된다", async () => {
    api.patch.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<NoticesManage />);
    const table = within(await screen.findByTestId("notices-desktop-table"));

    await user.click(table.getByRole("button", { name: "수정" }));
    await user.click(screen.getByRole("checkbox", { name: "상단 고정" }));
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith(
        "/church/admin/notices/1",
        expect.objectContaining({ featured: false }),
      ),
    );
  });

  it("공지 삭제 시 deleteNotice(DELETE)를 호출하고 목록을 다시 불러온다", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.delete.mockResolvedValue({ data: null });
    const user = userEvent.setup();
    renderWithChurch(<NoticesManage />);
    const table = within(await screen.findByTestId("notices-desktop-table"));

    await user.click(table.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/church/admin/notices/1"));
    await waitFor(() => expect(api.get).toHaveBeenCalledTimes(2));
  });
});
