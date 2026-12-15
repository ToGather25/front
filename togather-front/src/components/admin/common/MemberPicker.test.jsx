import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import MemberPicker from "./MemberPicker";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

describe("MemberPicker", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("교적부 검색 결과를 고르면 이름과 memberId(publicId)를 함께 onChange한다", async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          content: [
            {
              id: "m-public-1",
              name: "홍길동",
              birthDate: "",
              phone: "",
              newcomer: false,
              registeredAt: "",
            },
          ],
          pageInfo: { page: 0, size: 10, totalElements: 1, totalPages: 1 },
        },
      },
    });
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<MemberPicker churchId="1" label="담당자" value="" onChange={onChange} />);

    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    expect(onChange).toHaveBeenCalledWith("홍길동", "m-public-1");
  });

  it("직접 입력으로 전환하면 입력한 이름과 memberId null을 onChange한다", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(<MemberPicker churchId="1" label="담당자" value="" onChange={onChange} />);

    await user.click(screen.getByRole("button", { name: "직접 입력" }));
    fireEvent.change(screen.getByPlaceholderText("담당자 이름 직접 입력 (교적부에 없는 사람)"), {
      target: { value: "김철수" },
    });

    expect(onChange).toHaveBeenLastCalledWith("김철수", null);
  });

  it("label prop에 따라 라벨과 직접입력 placeholder가 바뀐다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<MemberPicker churchId="1" label="봉사자" value="" onChange={vi.fn()} />);

    expect(screen.getByText("봉사자")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "직접 입력" }));
    expect(
      screen.getByPlaceholderText("봉사자 이름 직접 입력 (교적부에 없는 사람)"),
    ).toBeInTheDocument();
  });
});
