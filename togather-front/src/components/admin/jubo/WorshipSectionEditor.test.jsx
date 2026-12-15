import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render as rtlRender, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/contexts/ToastContext";
import WorshipSectionEditor from "./WorshipSectionEditor";

// 담당자 입력이 이제 MemberPicker(useToast 사용)라 ToastProvider가 필요하다.
function render(ui) {
  return rtlRender(<ToastProvider>{ui}</ToastProvider>);
}

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), put: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

function mockPrefill() {
  api.get.mockImplementation((url) => {
    if (url.includes("worship-services")) {
      return Promise.resolve({ data: { data: [{ label: "주일 오전예배", time: "오전 9:00" }] } });
    }
    if (url.includes("worship-order")) {
      return Promise.resolve({
        data: { data: { "주일 오전예배": [{ role: "예배 부름", name: "성가대" }] } },
      });
    }
    return Promise.reject(new Error(`unexpected url: ${url}`));
  });
}

describe("WorshipSectionEditor — 라벨 없이 여러 예배를 추가해도 순서표가 서로 덮어쓰지 않는다", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrefill();
  });

  it("라벨을 입력하지 않은 예배를 두 개 추가하고 각각 순서를 입력해도 서로의 데이터가 섞이지 않는다", async () => {
    const user = userEvent.setup();
    render(<WorshipSectionEditor churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    await user.click(screen.getByRole("button", { name: "+ 예배 추가" }));
    await user.click(screen.getByRole("button", { name: "+ 예배 추가" }));

    // 새로 추가된 두 예배는 라벨이 비어있으므로 "(이름 없음)" 칩이 두 개 보인다
    const unnamedChips = screen.getAllByRole("button", { name: "(이름 없음)" });
    expect(unnamedChips).toHaveLength(2);

    // 첫 번째 "(이름 없음)" 예배를 선택해 순서를 하나 추가한다
    await user.click(unnamedChips[0]);
    await user.click(screen.getByRole("button", { name: "+ 순서 추가" }));
    const roleInputsAfterFirst = screen.getAllByLabelText("역할");
    await user.type(roleInputsAfterFirst[roleInputsAfterFirst.length - 1], "첫번째예배순서");

    // 두 번째 "(이름 없음)" 예배로 전환해도 방금 입력한 순서가 보이면 안 된다(id 기반 분리 확인)
    const unnamedChipsAfter = screen.getAllByRole("button", { name: "(이름 없음)" });
    await user.click(unnamedChipsAfter[1]);
    expect(screen.queryByDisplayValue("첫번째예배순서")).not.toBeInTheDocument();
  });
});

describe("WorshipSectionEditor — 담당자 교적부 연결", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrefill();
  });

  it("담당자를 교적부에서 검색해 고르면 memberId가 getDraft 결과에 포함된다", async () => {
    api.get.mockImplementation((url) => {
      if (url.includes("worship-services")) {
        return Promise.resolve({ data: { data: [{ label: "주일 오전예배", time: "오전 9:00" }] } });
      }
      if (url.includes("worship-order")) {
        return Promise.resolve({
          data: { data: { "주일 오전예배": [{ role: "예배 부름", name: "" }] } },
        });
      }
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
    render(<WorshipSectionEditor ref={ref} churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    const draft = ref.current.getDraft();
    expect(draft.WORSHIP_ORDER["주일 오전예배"][0]).toMatchObject({
      name: "홍길동",
      memberId: "m-public-1",
    });
  });
});
