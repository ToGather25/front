import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import HistoryEditor from "./HistoryEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const CHURCH = {
  history: {
    description: "연혁 소개",
    foundedYear: 1985,
    items: [
      { era: "1980~", image: null, events: [{ date: "1985-03-01", content: "설립 예배" }] },
      { era: "2020~", image: null, events: [{ date: "2021.10.13", content: "창립 36주년" }] },
    ],
  },
};

describe("HistoryEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("기존 연혁 박스를 그대로 보여준다(날짜 형식과 무관하게 자유 텍스트로)", () => {
    renderWithChurch(<HistoryEditor />, { church: CHURCH });
    expect(screen.getByDisplayValue("1985")).toBeInTheDocument();
    expect(screen.getByDisplayValue("1980~")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2020~")).toBeInTheDocument();
    expect(screen.getByDisplayValue("1985-03-01")).toBeInTheDocument();
    expect(screen.getByDisplayValue("2021.10.13")).toBeInTheDocument();
    expect(screen.getByDisplayValue("설립 예배")).toBeInTheDocument();
  });

  it("날짜 입력란에는 직접 타이핑도 되고, 달력 아이콘으로 고른 날짜도 같은 입력란에 채워진다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<HistoryEditor />, { church: CHURCH });

    const dateInput = screen.getAllByLabelText("연혁 날짜")[0];
    await user.clear(dateInput);
    await user.type(dateInput, "자유 입력 텍스트");
    expect(dateInput).toHaveValue("자유 입력 텍스트");

    await user.click(within(dateInput.parentElement).getByLabelText("날짜 선택"));
    const popover = within(screen.getByTestId("date-picker-popover"));
    await user.selectOptions(popover.getByLabelText("연도 선택"), "2026");
    await user.selectOptions(popover.getByLabelText("월 선택"), "3");
    await user.click(popover.getByText("6", { exact: true }));

    expect(dateInput).toHaveValue("2026.04.06");
  });

  it("박스를 위/아래로 이동하면 그 순서 그대로 저장된다", async () => {
    api.put.mockResolvedValue({});
    api.patch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<HistoryEditor />, { church: CHURCH });

    await user.click(screen.getAllByRole("button", { name: "박스 아래로 이동" })[0]);
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/HISTORY",
        expect.objectContaining({
          items: [
            { era: "2020~", image: null, events: [{ date: "2021.10.13", content: "창립 36주년" }] },
            { era: "1980~", image: null, events: [{ date: "1985-03-01", content: "설립 예배" }] },
          ],
        }),
      ),
    );
  });

  it("연혁 내용은 50자를 넘겨 입력할 수 없다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<HistoryEditor />, { church: CHURCH });

    const contentInput = screen.getAllByLabelText("연혁 내용")[0];
    await user.clear(contentInput);
    await user.type(contentInput, "가".repeat(60));

    expect(contentInput.value).toHaveLength(50);
    expect(screen.getByText("50/50자")).toBeInTheDocument();
  });

  it("박스를 삭제하면 그 안의 연혁 항목도 함께 사라진다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<HistoryEditor />, { church: CHURCH });
    expect(screen.getByDisplayValue("설립 예배")).toBeInTheDocument();

    await user.click(screen.getAllByRole("button", { name: "박스 삭제" })[0]);

    expect(screen.queryByDisplayValue("설립 예배")).not.toBeInTheDocument();
    expect(screen.getByDisplayValue("창립 36주년")).toBeInTheDocument();
  });

  it("설립일을 입력하면 설립년도가 같은 연도로 맞춰지고, 저장 시 PATCH로 날짜를 보낸다", async () => {
    api.put.mockResolvedValue({});
    api.patch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<HistoryEditor />, { church: CHURCH });

    await user.click(screen.getByLabelText("설립일 (선택)"));
    const popover = within(screen.getByTestId("date-picker-popover"));
    await user.selectOptions(popover.getByLabelText("연도 선택"), "1990");
    await user.selectOptions(popover.getByLabelText("월 선택"), "4");
    await user.click(popover.getByText("1", { exact: true }));
    expect(screen.getByDisplayValue("1990")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/church/admin/intro/HISTORY", {
        foundedDate: "1990-05-01",
      }),
    );
    expect(api.put).toHaveBeenCalledWith(
      "/church/admin/intro/HISTORY",
      expect.not.objectContaining({ foundedDate: expect.anything() }),
    );
  });

  it("설립일을 지우면 PATCH로 null을 보내 날짜를 삭제한다", async () => {
    api.put.mockResolvedValue({});
    api.patch.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<HistoryEditor />, {
      church: { history: { ...CHURCH.history, foundedDate: "1985-03-01" } },
    });

    await user.click(screen.getByRole("button", { name: "날짜 지우기" }));
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.patch).toHaveBeenCalledWith("/church/admin/intro/HISTORY", {
        foundedDate: null,
      }),
    );
  });
});
