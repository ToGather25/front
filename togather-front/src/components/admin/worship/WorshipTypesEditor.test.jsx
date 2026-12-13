import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import WorshipTypesEditor from "./WorshipTypesEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

function mockGet(schedule = { regular: [], departments: [] }) {
  api.get.mockImplementation((url) => {
    if (url === "/church/worship-schedule") return Promise.resolve({ data: { data: schedule } });
    return Promise.reject(new Error(`unexpected GET ${url}`));
  });
}

describe("WorshipTypesEditor — 예배 종류 설정 (실API 연동)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("저장을 누르면 예배 시간표를 저장한다", async () => {
    mockGet();
    api.put.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<WorshipTypesEditor />, { withRouter: true });

    await screen.findByText("예배 종류 설정");
    await user.click(screen.getByRole("button", { name: "변경사항 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/worship-schedule",
        expect.objectContaining({ regular: [], departments: [] }),
      ),
    );
    expect(await screen.findByText("저장되었습니다")).toBeInTheDocument();
  });

  it("요일 체크박스 + 시간 선택으로 예배 시간표 한 줄을 만들어 저장한다", async () => {
    mockGet();
    api.put.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<WorshipTypesEditor />, { withRouter: true });

    await user.click(await screen.findByText("정기 예배 추가"));
    await user.type(screen.getByLabelText("정기 예배 1 예배명"), "2부 예배");
    await user.click(screen.getByRole("button", { name: "주일" }));
    await user.click(screen.getByRole("button", { name: "수" }));
    await user.click(screen.getByLabelText("정기 예배 1 시간"));
    await user.click(screen.getByRole("button", { name: "14시" }));
    await user.click(screen.getByRole("button", { name: "00분" }));

    await user.click(screen.getByRole("button", { name: "변경사항 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/worship-schedule",
        expect.objectContaining({
          regular: [{ name: "2부 예배", time: "매주 주일·수 오후 2시", location: "" }],
        }),
      ),
    );
  });

  // 회귀 테스트: 기존에 저장된 요일+시간 값을 열었을 때 선택 UI에 그 값이 그대로
  // 복원돼야 한다 — 복원되지 않으면(버그 당시 항상 빈 상태로 시작) 다른 요일를
  // 하나만 추가로 눌러도 기존 시간이 통째로 날아가 "주일"처럼 요일명만 남았다.
  it("기존 요일+시간 값을 열면 선택 UI에 그대로 복원되고, 다른 요일을 추가해도 기존 시간이 유지된다", async () => {
    mockGet({
      regular: [{ name: "1부 예배", time: "주일 오전 9시", location: "본당" }],
      departments: [],
    });
    api.put.mockResolvedValue({ data: { data: {} } });
    const user = userEvent.setup();
    renderWithChurch(<WorshipTypesEditor />, { withRouter: true });

    await screen.findByDisplayValue("1부 예배");
    expect(screen.getByRole("button", { name: "주일" })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByLabelText("정기 예배 1 시간")).toHaveTextContent("오전 9시");

    await user.click(screen.getByRole("button", { name: "수" }));
    await user.click(screen.getByRole("button", { name: "변경사항 저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/worship-schedule",
        expect.objectContaining({
          regular: [{ name: "1부 예배", time: "매주 주일·수 오전 9시", location: "본당" }],
        }),
      ),
    );
  });
});
