import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import DistrictMeetingsEditor from "./DistrictMeetingsEditor";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const CHURCH = {
  districtMeetings: [
    { name: "1구역", leader: "홍길동 구역장", members: 8, time: "매주 목요일 오후 7:30", location: "구역장 댁" },
  ],
};

describe("DistrictMeetingsEditor", () => {
  beforeEach(() => vi.clearAllMocks());

  it("기존 구역 값을 입력창에 채운다(인원은 문자열로 표시)", () => {
    renderWithChurch(<DistrictMeetingsEditor />, { church: CHURCH });
    expect(screen.getByDisplayValue("1구역")).toBeInTheDocument();
    expect(screen.getByDisplayValue("8")).toBeInTheDocument();
    // 구역장은 자유 텍스트가 아니라 교적부 검색 폼(MemberPicker)으로 입력한다.
    expect(screen.getByRole("button", { name: "홍길동 구역장" })).toBeInTheDocument();
  });

  it("구역장을 교적부에서 검색해 고르면 memberId가 저장 데이터에 포함된다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/members") {
        return Promise.resolve({
          data: {
            data: {
              content: [
                { id: "m-public-1", name: "박권사", birthDate: "", phone: "", newcomer: false, registeredAt: "" },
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
    renderWithChurch(<DistrictMeetingsEditor />, { church: CHURCH });

    await user.click(screen.getByRole("button", { name: "홍길동 구역장" }));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "박권사");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "박권사" }));
    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith(
        "/church/admin/intro/DISTRICT_MEETINGS",
        expect.arrayContaining([
          expect.objectContaining({ leader: "박권사", leaderMemberId: "m-public-1" }),
        ]),
      ),
    );
  });

  it("인원 입력칸은 숫자만 입력되는 number 타입이다", () => {
    renderWithChurch(<DistrictMeetingsEditor />, { church: CHURCH });
    expect(screen.getByLabelText("구역 1 인원")).toHaveAttribute("type", "number");
  });

  it("저장하면 인원을 숫자로 변환해 PUT /church/admin/intro/DISTRICT_MEETINGS를 호출한다", async () => {
    api.put.mockResolvedValue({});
    const user = userEvent.setup();
    renderWithChurch(<DistrictMeetingsEditor />, { church: CHURCH });

    await user.click(screen.getByRole("button", { name: "저장" }));

    await waitFor(() =>
      expect(api.put).toHaveBeenCalledWith("/church/admin/intro/DISTRICT_MEETINGS", [
        { name: "1구역", leader: "홍길동 구역장", members: 8, time: "매주 목요일 오후 7:30", location: "구역장 댁" },
      ]),
    );
  });
});
