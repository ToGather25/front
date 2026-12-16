import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render as rtlRender, screen, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/contexts/ToastContext";
import VolunteerSectionEditor from "./VolunteerSectionEditor";

// 1부/2부 담당 입력이 이제 MemberPicker(useToast 사용)라 ToastProvider가 필요하다.
function render(ui) {
  return rtlRender(<ToastProvider>{ui}</ToastProvider>);
}

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const INITIAL = { VOLUNTEER: [{ role: "대표기도", part1: "", part2: "" }] };

describe("VolunteerSectionEditor — 1부/2부 담당 교적부 연결", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("1부 담당을 교적부에서 검색해 고르면 part1MemberId가 getDraft 결과에 포함된다", async () => {
    api.get.mockImplementation((url) => {
      if (url === "/church/admin/members") {
        return Promise.resolve({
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
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
    const ref = { current: null };
    const user = userEvent.setup();
    render(<VolunteerSectionEditor ref={ref} churchId="church-1" initialSections={INITIAL} />);
    await screen.findByDisplayValue("대표기도");

    // "1부 담당"이 먼저 렌더되므로 "교적부에서 검색" 버튼 중 첫 번째가 1부 쪽이다.
    await user.click(screen.getAllByRole("button", { name: "교적부에서 검색" })[0]);
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    const draft = ref.current.getDraft();
    expect(draft.VOLUNTEER[0]).toMatchObject({ part1: "홍길동", part1MemberId: "m-public-1" });
  });

  it("직접 입력으로 전환해 입력하면 memberId 없이 저장된다", async () => {
    const ref = { current: null };
    const user = userEvent.setup();
    render(<VolunteerSectionEditor ref={ref} churchId="church-1" initialSections={INITIAL} />);
    await screen.findByDisplayValue("대표기도");

    await user.click(screen.getAllByRole("button", { name: "직접 입력" })[1]);
    fireEvent.change(screen.getByPlaceholderText("2부 담당 이름 직접 입력 (교적부에 없는 사람)"), {
      target: { value: "김철수" },
    });

    const draft = ref.current.getDraft();
    expect(draft.VOLUNTEER[0].part2).toBe("김철수");
    expect(draft.VOLUNTEER[0].part2MemberId).toBeFalsy();
  });
});
