import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import { toDateKey } from "@/utils/date";
import ScheduleTab from "./ScheduleTab";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const SCHEDULES = [
  {
    id: 1,
    title: "1구역 모임",
    date: "2026-02-18",
    memo: "옥길동 · 19:30",
    status: "참석 예정",
  },
];

describe("ScheduleTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("요일 입력 필드와 상태 배지가 없다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<ScheduleTab schedules={SCHEDULES} setSchedules={() => {}} />);

    // "요일"/상태 배지는 원래 일정 추가 모달 안에 있던 필드였다 — 데스크톱 목록에는
    // 별도로 StatusBadge가 쓰이므로(의도된 디자인) 모달 범위로 좁혀서 검증한다.
    await user.click(screen.getAllByRole("button", { name: "일정 추가" })[0]);
    const modal = within(screen.getByRole("heading", { name: "일정 추가" }).closest(".relative"));
    expect(modal.queryByText("요일")).not.toBeInTheDocument();
    expect(modal.queryByText("참석 예정")).not.toBeInTheDocument();
  });

  it("일정을 추가하면 addMySchedule을 호출한다", async () => {
    api.post.mockResolvedValue({
      data: { data: { id: 2, title: "새 일정", date: "2026-03-15", memo: "14:30" } },
    });
    const setSchedules = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<ScheduleTab schedules={SCHEDULES} setSchedules={setSchedules} />);

    await user.click(screen.getAllByRole("button", { name: "일정 추가" })[0]);
    await user.type(screen.getByPlaceholderText("예) 새가족 모임"), "새 일정");

    // 날짜 · 시간은 커스텀 달력/시간 팝오버로 입력한다.
    await user.click(screen.getByRole("button", { name: "연.월.일" }));
    await user.click(screen.getByRole("button", { name: "15" }));
    await user.click(screen.getByRole("button", { name: "--:--" }));
    await user.click(screen.getByRole("button", { name: "14" }));
    await user.click(screen.getByRole("button", { name: "30" }));

    await user.click(screen.getByRole("button", { name: "추가" }));

    const today = new Date();
    const expectedDate = toDateKey(today.getFullYear(), today.getMonth(), 15);
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/my/schedules", {
        title: "새 일정",
        date: expectedDate,
        memo: "14:30",
      }),
    );
  });

  it("일정을 삭제하면 deleteMySchedule을 호출한다", async () => {
    api.delete.mockResolvedValue({ data: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const setSchedules = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<ScheduleTab schedules={SCHEDULES} setSchedules={setSchedules} />);

    await user.click(screen.getAllByText("1구역 모임")[0]);
    await user.click(screen.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/my/schedules/1"));
  });
});
