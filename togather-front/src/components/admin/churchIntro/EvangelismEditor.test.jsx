import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import EvangelismEditor from "./EvangelismEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const CHURCH = {
  evangelism: {
    description: "전도회 소개 문구",
    leader: { name: "홍길동 집사", tel: "010-0000-0000" },
    schedule: "매주 토요일 오전 9:30",
    activities: [{ name: "노방전도", schedule: "매주 토요일", location: "교회 주변" }],
  },
};

describe("EvangelismEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("기존 값을 입력창에 채운다", () => {
    renderWithChurch(<EvangelismEditor />, { church: CHURCH });
    expect(screen.getByDisplayValue("전도회 소개 문구")).toBeInTheDocument();
    // 회장은 자유 텍스트 입력이 아니라 교적부 검색 버튼(MemberPicker)으로 보인다.
    expect(screen.getByRole("button", { name: "홍길동 집사" })).toBeInTheDocument();
    expect(screen.getByDisplayValue("노방전도")).toBeInTheDocument();
  });

  it("저장하면 빈 행은 제외하고 PUT /church/admin/intro/EVANGELISM을 호출한다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<EvangelismEditor />, { church: CHURCH });

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/EVANGELISM",
        expect.objectContaining({
          description: "전도회 소개 문구",
          leader: { name: "홍길동 집사", memberId: null, tel: "010-0000-0000" },
          activities: [{ name: "노방전도", schedule: "매주 토요일", location: "교회 주변" }],
        }),
      ),
    );
  });

  it("회장을 교적부에서 검색해 고르면 memberId가 저장 데이터에 포함된다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/members") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                { id: "m-public-1", name: "홍길동", birthDate: "", phone: "", newcomer: false, registeredAt: "" },
              ],
              pageInfo: { page: 0, size: 10, totalElements: 1, totalPages: 1 },
            },
          },
        });
      }
      return Promise.reject(new Error(`unexpected GET ${url}`));
    });
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<EvangelismEditor />, { church: CHURCH });

    await user.click(screen.getByRole("button", { name: "홍길동 집사" }));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/EVANGELISM",
        expect.objectContaining({
          leader: expect.objectContaining({ name: "홍길동", memberId: "m-public-1" }),
        }),
      ),
    );
  });
});
