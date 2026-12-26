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
    renderWithChurch(
      <MemberPicker churchId="1" label="담당자" value="" onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "교적부에서 검색" }));
    await user.type(
      screen.getByPlaceholderText("이름으로 교적부 검색"),
      "홍길동",
    );
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    // 직분 상세 조회는 따로 모킹하지 않았으니 실패 폴백으로 role은 빈 값, phone은
    // 검색 목록에 있던 값(여기선 "")을 그대로 들고 온다.
    expect(onChange).toHaveBeenCalledWith("홍길동", "m-public-1", {
      role: "",
      phone: "",
      photoUrl: "",
    });
  });

  it("검색 결과에 생년월일을 같이 보여줘 동명이인을 구분할 수 있다", async () => {
    api.get.mockResolvedValue({
      data: {
        data: {
          content: [
            {
              id: "m-public-1",
              name: "홍길동",
              birthDate: "1990-03-15",
              phone: "",
              newcomer: false,
              registeredAt: "",
            },
            {
              id: "m-public-2",
              name: "홍길동",
              birthDate: "1965-11-02",
              phone: "",
              newcomer: false,
              registeredAt: "",
            },
          ],
          pageInfo: { page: 0, size: 10, totalElements: 2, totalPages: 1 },
        },
      },
    });
    const user = userEvent.setup();
    renderWithChurch(
      <MemberPicker churchId="1" label="담당자" value="" onChange={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "교적부에서 검색" }));
    await user.type(
      screen.getByPlaceholderText("이름으로 교적부 검색"),
      "홍길동",
    );
    await user.click(screen.getByRole("button", { name: "검색" }));

    expect(await screen.findByText("1990.03.15")).toBeInTheDocument();
    expect(screen.getByText("1965.11.02")).toBeInTheDocument();
  });

  it("직접 입력으로 전환하면 입력한 이름과 memberId null을 onChange한다", async () => {
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(
      <MemberPicker churchId="1" label="담당자" value="" onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "직접 입력" }));
    fireEvent.change(
      screen.getByPlaceholderText("담당자 이름 직접 입력 (교적부에 없는 사람)"),
      {
        target: { value: "김철수" },
      },
    );

    expect(onChange).toHaveBeenLastCalledWith("김철수", null, null);
  });

  it("label prop에 따라 라벨과 직접입력 placeholder가 바뀐다", async () => {
    const user = userEvent.setup();
    renderWithChurch(
      <MemberPicker churchId="1" label="봉사자" value="" onChange={vi.fn()} />,
    );

    expect(screen.getByText("봉사자")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "직접 입력" }));
    expect(
      screen.getByPlaceholderText("봉사자 이름 직접 입력 (교적부에 없는 사람)"),
    ).toBeInTheDocument();
  });

  it("기본 모드에서는 입력칸이 버튼이라 타이핑할 수 없고, 눌러야 검색 팝업이 뜬다", () => {
    renderWithChurch(
      <MemberPicker churchId="1" label="담당자" value="" onChange={vi.fn()} />,
    );

    expect(
      screen.queryByPlaceholderText("이름으로 교적부 검색"),
    ).not.toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "교적부에서 검색" }),
    ).toBeInTheDocument();
  });

  it("고른 사람의 직분/연락처 상세를 조회해서 함께 onChange한다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/members") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                {
                  id: "m-public-1",
                  name: "홍길동",
                  phone: "010-1111-2222",
                  registeredAt: "",
                },
              ],
              pageInfo: { page: 0, size: 10, totalElements: 1, totalPages: 1 },
            },
          },
        });
      }
      if (url === "/church/admin/members/m-public-1") {
        return Promise.resolve({
          data: {
            data: {
              role: "집사",
              phone: "010-1111-2222",
              photoUrl: "https://example.com/photo.jpg",
            },
          },
        });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
    const onChange = vi.fn();
    const user = userEvent.setup();
    renderWithChurch(
      <MemberPicker churchId="1" label="담당자" value="" onChange={onChange} />,
    );

    await user.click(screen.getByRole("button", { name: "교적부에서 검색" }));
    await user.type(
      screen.getByPlaceholderText("이름으로 교적부 검색"),
      "홍길동",
    );
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    expect(onChange).toHaveBeenCalledWith("홍길동", "m-public-1", {
      role: "집사",
      phone: "010-1111-2222",
      photoUrl: "https://example.com/photo.jpg",
    });
  });

  it("ESC를 누르면 팝업이 닫힌다", async () => {
    const user = userEvent.setup();
    renderWithChurch(
      <MemberPicker churchId="1" label="담당자" value="" onChange={vi.fn()} />,
    );

    await user.click(screen.getByRole("button", { name: "교적부에서 검색" }));
    expect(
      screen.getByPlaceholderText("이름으로 교적부 검색"),
    ).toBeInTheDocument();

    await user.keyboard("{Escape}");
    expect(
      screen.queryByPlaceholderText("이름으로 교적부 검색"),
    ).not.toBeInTheDocument();
  });
});
