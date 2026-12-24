import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { render as rtlRender, screen, within } from "@testing-library/react";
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

describe("WorshipSectionEditor — 사회/대표기도/설교/성경봉독 고정 순서", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrefill();
  });

  it("예배를 추가하면 사회/대표기도/설교/성경봉독이 항상 먼저 들어가 있다", async () => {
    const user = userEvent.setup();
    const ref = { current: null };
    render(<WorshipSectionEditor ref={ref} churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    await user.click(screen.getByRole("button", { name: "+ 예배 추가" }));
    const unnamedChip = screen.getByRole("button", { name: "(이름 없음)" });
    await user.click(unnamedChip);

    expect(screen.getByText("사회")).toBeInTheDocument();
    expect(screen.getByText("대표기도")).toBeInTheDocument();
    expect(screen.getByText("설교")).toBeInTheDocument();
    expect(screen.getByText("성경봉독")).toBeInTheDocument();
    expect(screen.getByPlaceholderText("설교 제목")).toBeInTheDocument();
  });

  it("설교 제목과 성경봉독 구절을 입력하면 getDraft 결과에 반영된다", async () => {
    const user = userEvent.setup();
    const ref = { current: null };
    render(<WorshipSectionEditor ref={ref} churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    await user.type(screen.getByPlaceholderText("설교 제목"), "감사하는 자가 되라");

    const scriptureBook = screen.getByLabelText("성경 책");
    await user.selectOptions(scriptureBook, "로마서");
    await user.selectOptions(screen.getByLabelText("시작 장"), "2");
    await user.selectOptions(screen.getByLabelText("시작 절"), "27");

    const draft = ref.current.getDraft();
    const order = draft.WORSHIP_ORDER["주일 오전예배"];
    expect(order.find((r) => r.role === "설교")).toMatchObject({ sermonTitle: "감사하는 자가 되라" });
    expect(order.find((r) => r.role === "성경봉독")).toMatchObject({ name: "로마서 2장 27절" });
  });

  it("기존에 저장된 커스텀 순서(예배 부름)는 고정 순서 뒤에 그대로 남는다", async () => {
    render(<WorshipSectionEditor churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    const roleInput = screen.getByDisplayValue("예배 부름");
    const row = roleInput.closest(".border-grey-2");
    expect(within(row).getByRole("button", { name: "성가대" })).toBeInTheDocument();
  });
});

describe("WorshipSectionEditor — 순서 이동(사회 제외)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrefill();
  });

  it("사회 카드에는 이동/삭제 버튼이 없다", async () => {
    render(<WorshipSectionEditor churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    const hostCard = screen.getByText("사회").closest(".rounded-xl");
    expect(within(hostCard).queryByText("↑")).not.toBeInTheDocument();
    expect(within(hostCard).queryByText("삭제")).not.toBeInTheDocument();
  });

  it("사회/대표기도/설교 카드는 다른 색으로 구분되고, 성경봉독·커스텀 순서는 그대로다", async () => {
    render(<WorshipSectionEditor churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    expect(screen.getByText("사회").closest(".rounded-xl")).toHaveClass("bg-bluegrey-1");
    expect(screen.getByText("대표기도").closest(".rounded-xl")).toHaveClass("bg-bluegrey-1");
    expect(screen.getByText("설교").closest(".rounded-xl")).toHaveClass("bg-bluegrey-1");
    expect(screen.getByText("성경봉독").closest(".rounded-xl")).not.toHaveClass("bg-bluegrey-1");
    expect(screen.getByDisplayValue("예배 부름").closest(".rounded-xl")).not.toHaveClass(
      "bg-bluegrey-1",
    );
  });

  it("↑ 버튼을 누르면 성경봉독이 설교보다 앞으로 이동하고 getDraft에도 반영된다", async () => {
    const user = userEvent.setup();
    const ref = { current: null };
    render(<WorshipSectionEditor ref={ref} churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    const scriptureCard = screen.getByText("성경봉독").closest(".border-grey-2");
    await user.click(within(scriptureCard).getByRole("button", { name: "성경봉독 위로 이동" }));

    const draft = ref.current.getDraft();
    const roles = draft.WORSHIP_ORDER["주일 오전예배"].map((r) => r.role);
    // 사회는 순서 배열의 맨 앞에 그대로 있고(순서 목록과 무관), 기존 커스텀 순서("예배
    // 부름")는 자리를 지킨 채로, 성경봉독만 설교 앞으로 옮겨진다.
    expect(roles).toEqual(["사회", "예배 부름", "대표기도", "성경봉독", "설교"]);
  });

  it("순서 목록의 맨 첫 줄은 위로 이동 버튼이 비활성화된다", async () => {
    render(<WorshipSectionEditor churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    // 프리필 데이터상 커스텀 순서("예배 부름")가 사회 바로 뒤, 즉 순서 목록의 첫 줄이다.
    const firstCard = screen.getByDisplayValue("예배 부름").closest(".border-grey-2");
    expect(within(firstCard).getByRole("button", { name: "예배 부름 위로 이동" })).toBeDisabled();
  });

  it("재조정한 순서는 다시 열어도(초기 데이터로 다시 받아도) 그대로 유지된다", async () => {
    // ensureFixedRows가 이미 저장된 순서를 기본 순서로 되돌리지 않는지 확인하는 회귀 테스트.
    api.get.mockImplementation((url) => {
      if (url.includes("worship-services")) {
        return Promise.resolve({ data: { data: [{ label: "주일 오전예배", time: "오전 9:00" }] } });
      }
      if (url.includes("worship-order")) {
        return Promise.resolve({
          data: {
            data: {
              "주일 오전예배": [
                { role: "사회", name: "김장로" },
                { role: "성경봉독", name: "로마서 2장 27절" },
                { role: "설교", name: "이치원 목사", sermonTitle: "감사" },
                { role: "대표기도", name: "박권사" },
              ],
            },
          },
        });
      }
      return Promise.reject(new Error(`unexpected url: ${url}`));
    });
    const ref = { current: null };
    render(<WorshipSectionEditor ref={ref} churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    const draft = ref.current.getDraft();
    const roles = draft.WORSHIP_ORDER["주일 오전예배"].map((r) => r.role);
    expect(roles).toEqual(["사회", "성경봉독", "설교", "대표기도"]);
  });
});

describe("WorshipSectionEditor — 라벨 없이 여러 예배를 추가해도 순서표가 서로 덮어쓰지 않는다", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockPrefill();
  });

  it("라벨을 입력하지 않은 예배를 두 개 추가하고 각각 커스텀 순서를 입력해도 서로의 데이터가 섞이지 않는다", async () => {
    const user = userEvent.setup();
    render(<WorshipSectionEditor churchId="church-1" juboId={1} />);
    await screen.findByDisplayValue("주일 오전예배");

    await user.click(screen.getByRole("button", { name: "+ 예배 추가" }));
    await user.click(screen.getByRole("button", { name: "+ 예배 추가" }));

    // 새로 추가된 두 예배는 라벨이 비어있으므로 "(이름 없음)" 칩이 두 개 보인다
    const unnamedChips = screen.getAllByRole("button", { name: "(이름 없음)" });
    expect(unnamedChips).toHaveLength(2);

    // 첫 번째 "(이름 없음)" 예배를 선택해 커스텀 순서를 하나 추가한다
    await user.click(unnamedChips[0]);
    await user.click(screen.getByRole("button", { name: "+ 순서 추가" }));
    const roleSelect = screen.getByRole("combobox", { name: "역할" });
    await user.selectOptions(roleSelect, "직접 입력");
    const roleInput = screen.getByLabelText("역할");
    await user.type(roleInput, "첫번째예배순서");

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

    // "예배 부름"은 고정 역할(사회/대표기도/설교/성경봉독) 프리셋에 없는 값이라
    // 커스텀 행으로 자동 인식되어 텍스트 입력으로 보인다.
    const roleInput = screen.getByDisplayValue("예배 부름");
    const row = roleInput.closest(".border-grey-2");

    // 담당자 칸은 눌러야 교적부 검색 팝업이 뜬다(직접 타이핑이 아니다).
    await user.click(within(row).getByRole("button", { name: "교적부에서 검색" }));
    await user.type(screen.getByPlaceholderText("이름으로 교적부 검색"), "홍길동");
    await user.click(screen.getByRole("button", { name: "검색" }));
    await user.click(await screen.findByRole("button", { name: "홍길동" }));

    const draft = ref.current.getDraft();
    expect(draft.WORSHIP_ORDER["주일 오전예배"].find((r) => r.role === "예배 부름")).toMatchObject({
      name: "홍길동",
      memberId: "m-public-1",
    });
  });
});
