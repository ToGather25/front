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

const today = new Date();
const SCHEDULE_DATE = toDateKey(today.getFullYear(), today.getMonth(), 18);

const SCHEDULES = [
  {
    id: 1,
    title: "1구역 모임",
    date: SCHEDULE_DATE,
    location: "옥길동",
    startTime: "19:30",
    endTime: null,
    category: null,
    memo: null,
  },
];

describe("ScheduleTab", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("요일 입력 필드와 상태 배지가 없다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<ScheduleTab schedules={SCHEDULES} setSchedules={() => {}} />);

    // 추가 폼은 모바일 시트(md:hidden)와 데스크톱 팝업(hidden md:block)이 동시에 렌더되므로
    // (실제 브라우저에선 CSS로 한쪽만 보임) 데스크톱 팝업 쪽으로 좁혀서 검증한다.
    await user.click(screen.getAllByRole("button", { name: "일정 추가" })[0]);
    const modal = within(document.querySelector(".hidden.md\\:block"));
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
    const modal = within(document.querySelector(".hidden.md\\:block"));
    await user.type(modal.getByPlaceholderText("예) 구역 모임"), "새 일정");

    // 날짜 · 시간은 커스텀 달력/시간 팝오버로 입력한다. 시간은 시작/종료 두 칸이라
    // "--:--" 버튼이 두 개 뜨므로 첫 번째(시작 시간)를 쓴다.
    await user.click(modal.getByRole("button", { name: "연도. 월. 일." }));
    await user.click(modal.getByRole("button", { name: "15" }));
    await user.click(modal.getAllByRole("button", { name: "--:--" })[0]);
    await user.click(modal.getByRole("button", { name: "14" }));
    await user.click(modal.getByRole("button", { name: "30" }));

    await user.click(modal.getByRole("button", { name: "추가" }));

    const today = new Date();
    const expectedDate = toDateKey(today.getFullYear(), today.getMonth(), 15);
    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith("/my/schedules", {
        title: "새 일정",
        date: expectedDate,
        category: null,
        location: null,
        memo: null,
        startTime: "14:30",
        endTime: null,
      }),
    );
  });

  it("일정을 삭제하면 deleteMySchedule을 호출한다", async () => {
    api.delete.mockResolvedValue({ data: null });
    vi.spyOn(window, "confirm").mockReturnValue(true);
    const setSchedules = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<ScheduleTab schedules={SCHEDULES} setSchedules={setSchedules} />);

    // 캘린더로 바뀌어서 날짜 칸의 일정 칩을 눌러야 오른쪽 사이드바가 열리고,
    // 거기서 다시 일정을 눌러야 수정 모달(삭제 버튼 포함)이 열린다.
    const desktop = within(document.querySelector(".hidden.md\\:flex"));
    await user.click(desktop.getByText("1구역 모임"));
    const sidebar = within(document.querySelector(".animate-slideInRight"));
    await user.click(sidebar.getByText("1구역 모임"));
    // 수정 모달도 모바일 시트/데스크톱 팝업이 동시에 렌더되므로 데스크톱 쪽으로 좁힌다.
    // ".hidden.md:block"은 날짜 사이드바에도 쓰여서, 뒤에 렌더되는(= DOM 순서상 마지막)
    // 수정 모달 쪽을 집어야 한다.
    const hiddenMdBlocks = document.querySelectorAll(".hidden.md\\:block");
    const editModal = within(hiddenMdBlocks[hiddenMdBlocks.length - 1]);
    await user.click(editModal.getByRole("button", { name: "삭제" }));

    await waitFor(() => expect(api.delete).toHaveBeenCalledWith("/my/schedules/1"));
  });
});
