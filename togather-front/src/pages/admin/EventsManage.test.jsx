import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import EventsManage from "./EventsManage";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const EVENT = {
  id: 1,
  title: "여름 수련회",
  department: "청년부",
  date: "2999-01-01",
  startTime: null,
  endTime: null,
  location: "본당",
  description: "설명",
  canRegister: true,
  imageUrl: null,
};

const EVENT_NO_LOCATION = {
  ...EVENT,
  id: 2,
  title: "온라인 예배",
  location: null,
};

describe("EventsManage — 관리자 CRUD", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: [EVENT] } });
  });

  it("목록을 불러와 렌더링하고 더미 모드 안내 문구는 표시하지 않는다", async () => {
    renderWithChurch(<EventsManage />);
    const table = within(await screen.findByTestId("events-desktop-table"));
    expect(table.getByText("여름 수련회")).toBeInTheDocument();
    expect(screen.queryByText(/더미 모드/)).not.toBeInTheDocument();
  });

  it("신청현황 컬럼에 '신청가능' 배지와 신청 인원/정원을 표시한다", async () => {
    api.get.mockResolvedValue({
      data: { data: [{ ...EVENT, capacity: 50, registeredCount: 12 }] },
    });
    renderWithChurch(<EventsManage />);
    const table = within(await screen.findByTestId("events-desktop-table"));
    expect(table.getByText("신청가능")).toBeInTheDocument();
    expect(table.getByText("12 / 50명")).toBeInTheDocument();
  });

  it("정원이 없는 일정은 '명'만 표시한다", async () => {
    renderWithChurch(<EventsManage />);
    const table = within(await screen.findByTestId("events-desktop-table"));
    expect(table.getByText("0명")).toBeInTheDocument();
  });

  it("등록 폼은 기본적으로 정원·신청기간 입력 필드를 숨기고, 신청 받기를 체크하면 보여준다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    await screen.findByTestId("events-desktop-table");

    await user.click(screen.getByRole("button", { name: "일정 등록" }));
    expect(screen.queryByText("정원")).not.toBeInTheDocument();

    await user.click(screen.getByRole("checkbox", { name: "신청 받기" }));

    expect(screen.getByText("정원")).toBeInTheDocument();
    expect(screen.getByText("신청 시작일")).toBeInTheDocument();
    expect(screen.getByText("신청 마감일")).toBeInTheDocument();
  });

  it("일정 날짜/시작 시간/종료 시간을 텍스트로 직접 입력해 등록할 수 있다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: 2 } } });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    await screen.findByTestId("events-desktop-table");

    await user.click(screen.getByRole("button", { name: "일정 등록" }));
    await user.type(screen.getByPlaceholderText("일정명"), "가을 축제");
    await user.type(screen.getByLabelText("일정 날짜"), "2026-10-05");
    await user.type(screen.getByLabelText("시작 시간"), "14:00");
    await user.type(screen.getByLabelText("종료 시간"), "16:00");
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(api.post).toHaveBeenCalledWith(
      "/church/admin/events",
      expect.objectContaining({ date: "2026-10-05", startTime: "14:00", endTime: "16:00" }),
    );
  });

  it("시작 시간에서 미정을 누르면 시간이 비워지고, 저장 시 null로 전송된다", async () => {
    api.post.mockResolvedValue({ data: { data: { id: 2 } } });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    await screen.findByTestId("events-desktop-table");

    await user.click(screen.getByRole("button", { name: "일정 등록" }));
    await user.type(screen.getByPlaceholderText("일정명"), "번개 모임");
    await user.type(screen.getByLabelText("일정 날짜"), "2026-10-05");
    await user.type(screen.getByLabelText("시작 시간"), "14:00");
    await user.click(screen.getByRole("button", { name: "시작 시간 미정" }));

    expect(screen.getByLabelText("시작 시간")).toHaveValue("");

    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(api.post).toHaveBeenCalledWith(
      "/church/admin/events",
      expect.objectContaining({ startTime: null }),
    );
  });

  it("날짜/시간을 숫자만 입력해도 구분자가 자동으로 채워진다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    await screen.findByTestId("events-desktop-table");

    await user.click(screen.getByRole("button", { name: "일정 등록" }));
    await user.type(screen.getByLabelText("일정 날짜"), "20261005");
    await user.type(screen.getByLabelText("시작 시간"), "1400");

    expect(screen.getByLabelText("일정 날짜")).toHaveValue("2026-10-05");
    expect(screen.getByLabelText("시작 시간")).toHaveValue("14:00");
  });

  it("일정 날짜 형식이 틀리면 저장되지 않고 에러 문구를 보여준다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    await screen.findByTestId("events-desktop-table");

    await user.click(screen.getByRole("button", { name: "일정 등록" }));
    await user.type(screen.getByPlaceholderText("일정명"), "잘못된 날짜 테스트");
    // 구분자는 입력 중 자동으로 끼워지므로(날짜 입력 자동 마스킹), 일 자리를 비워
    // 형식 자체가 미완성인 값으로 검증 실패를 재현한다.
    await user.type(screen.getByLabelText("일정 날짜"), "202610");
    await user.click(screen.getByRole("button", { name: "등록" }));

    expect(
      await screen.findByText("일정 날짜는 YYYY-MM-DD 형식으로 입력해 주세요."),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("신청 이력이 있는 일정을 삭제하면(409/EV003) 구체적인 에러 안내를 보여주고 목록은 유지된다", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.delete.mockRejectedValue({ response: { status: 409, data: { code: "EV003" } } });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    const table1 = within(await screen.findByTestId("events-desktop-table"));

    await user.click(table1.getByRole("button", { name: "삭제" }));

    expect(
      await screen.findByText("신청 이력이 있는 일정은 삭제할 수 없습니다."),
    ).toBeInTheDocument();
    expect(table1.getByText("여름 수련회")).toBeInTheDocument();
  });

  it("그 외 삭제 실패는 일반 에러 안내를 보여준다", async () => {
    vi.spyOn(window, "confirm").mockReturnValue(true);
    api.delete.mockRejectedValue({ response: { status: 500, data: { code: "C004" } } });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    const table2 = within(await screen.findByTestId("events-desktop-table"));

    await user.click(table2.getByRole("button", { name: "삭제" }));

    expect(
      await screen.findByText("삭제에 실패했습니다. 잠시 후 다시 시도해 주세요."),
    ).toBeInTheDocument();
  });

  it("신청자 버튼을 누르면 신청자 명단을 조회해 보여준다", async () => {
    api.get
      .mockResolvedValueOnce({ data: { data: [EVENT] } }) // getEvents
      .mockResolvedValueOnce({ data: { data: [] } }) // getCommunities(카테고리 select용)
      .mockResolvedValueOnce({
        data: { data: [{ name: "홍길동", phone: "010-1234-5678" }] },
      });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    const table = within(await screen.findByTestId("events-desktop-table"));

    await user.click(table.getByRole("button", { name: "신청자" }));

    expect(api.get).toHaveBeenCalledWith("/church/admin/events/1/registrations");
    expect(await screen.findByText("홍길동")).toBeInTheDocument();
    expect(screen.getByText("010-1234-5678")).toBeInTheDocument();
  });

  it("주최 부서 선택지는 고정 분류(예배/교회 행사) 뒤에 실제 공동체 목록을 이어 보여준다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("/communities")) {
        return Promise.resolve({
          data: {
            data: [
              { id: 1, name: "청년부" },
              { id: 2, name: "선교회" },
            ],
          },
        });
      }
      return Promise.resolve({ data: { data: [EVENT] } });
    });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    await screen.findByTestId("events-desktop-table");

    await user.click(screen.getByRole("button", { name: "일정 등록" }));
    const departmentSelect = screen.getByRole("combobox");
    const optionLabels = [...departmentSelect.options].map((o) => o.value);

    expect(optionLabels).toEqual(["예배", "교회 행사", "청년부", "선교회"]);
  });

  it("location이 null인 일정이 있어도 검색 시 크래시하지 않고 정상 렌더링된다", async () => {
    api.get.mockResolvedValue({ data: { data: [EVENT, EVENT_NO_LOCATION] } });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    const table = within(await screen.findByTestId("events-desktop-table"));
    expect(table.getByText("온라인 예배")).toBeInTheDocument();

    await user.type(screen.getByPlaceholderText("일정명 / 장소 검색"), "여름");

    expect(table.getByText("여름 수련회")).toBeInTheDocument();
    expect(table.queryByText("온라인 예배")).not.toBeInTheDocument();
  });

  it("일정이 10개를 넘으면 10개씩 페이지로 나뉘고, 다음 페이지에서 나머지가 보인다", async () => {
    const events = Array.from({ length: 11 }, (_, i) => ({
      ...EVENT,
      id: i + 1,
      title: `일정 ${i + 1}`,
      date: `2999-01-${String(i + 1).padStart(2, "0")}`,
    }));
    api.get.mockResolvedValue({ data: { data: events } });
    const user = userEvent.setup();
    renderWithChurch(<EventsManage />);
    const table = within(await screen.findByTestId("events-desktop-table"));
    table.getByText("일정 11"); // 날짜 내림차순 정렬이라 1페이지엔 뒷번호들이 보인다

    expect(table.queryByText("일정 1")).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "2" }));

    expect(table.queryByText("일정 11")).not.toBeInTheDocument();
    expect(table.getByText("일정 1")).toBeInTheDocument();
  });
});
