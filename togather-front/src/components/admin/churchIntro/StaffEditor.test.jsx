import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import StaffEditor from "./StaffEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const CHURCH = {
  staff: {
    filterTags: ["#담임목사"],
    headPastor: {
      name: "임재호 목사",
      tel: "02-1234-5678",
      email: "",
      role: "",
      image: null,
      education: [],
      career: [],
    },
    clergy: [],
    elders: [],
    associateElders: [],
    retiredElders: [],
    missionaries: [{ name: "오범석 선교사", location: "태국", tel: "", email: "", image: null }],
  },
};

describe("StaffEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("담임목사·파송선교사 값을 입력창에 채운다", () => {
    renderWithChurch(<StaffEditor />, { church: CHURCH });
    expect(screen.getByDisplayValue("임재호 목사")).toBeInTheDocument();
    expect(screen.getByDisplayValue("오범석 선교사")).toBeInTheDocument();
  });

  it("파송 선교사에 인물 사진과 선교지 소식 카드 배경 사진, 두 개의 이미지 필드를 보여준다", () => {
    renderWithChurch(<StaffEditor />, { church: CHURCH });
    expect(screen.getByLabelText("파송 선교사 1 인물 사진")).toBeInTheDocument();
    expect(screen.getByLabelText("파송 선교사 1 선교지 소식 카드 배경 사진")).toBeInTheDocument();
  });

  it("저장하면 빈 행은 제외하고 PUT /church/admin/intro/STAFF를 호출한다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<StaffEditor />, { church: CHURCH });

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/STAFF",
        expect.objectContaining({
          headPastor: expect.objectContaining({ name: "임재호 목사" }),
          clergy: [],
          missionaries: [expect.objectContaining({ name: "오범석 선교사" })],
        }),
      ),
    );
  });

  it("담임목사 이름을 교적부에서 검색해 고르면 memberId가 저장 payload에 포함된다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/members") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                {
                  id: "m-public-1",
                  name: "임재호 목사",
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
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<StaffEditor />, { church: CHURCH });

    // 담임목사·파송선교사 이름 칸 각각이 MemberPicker라 "검색" 버튼이 여럿이다 —
    // 담임목사 카드가 먼저 렌더되므로 첫 번째가 담임목사 쪽이다.
    await user.click(screen.getAllByRole("button", { name: "검색" })[0]);
    await user.click(await screen.findByRole("button", { name: "임재호 목사" }));
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/STAFF",
        expect.objectContaining({
          headPastor: expect.objectContaining({ name: "임재호 목사", memberId: "m-public-1" }),
        }),
      ),
    );
  });
});
