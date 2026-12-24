import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, within, fireEvent } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import Gyojeokbu from "./Gyojeokbu";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn(), patch: vi.fn(), delete: vi.fn() },
}));

import api from "@/services/api";

const DIRECTORY = [
  { id: "m1", name: "김민수", role: "장로", region: "1구역", department: "남선교회 1지회", smallGroup: "에벤에셀 다락방" },
  { id: "m2", name: "이수진", role: "권사", region: "1구역", department: "여전도회 1지회", smallGroup: "에벤에셀 다락방" },
  { id: "m3", name: "김하은", role: "청년", region: "2구역", department: "청년부 2부", smallGroup: "호산나 셀" },
];

describe("Gyojeokbu — 로그인 가드", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    api.get.mockResolvedValue({ data: { data: DIRECTORY } });
  });

  it("비로그인 상태면 로그인 필요 모달을 보여주고 교인 정보는 렌더되지 않는다", async () => {
    renderWithChurch(<Gyojeokbu />, { withAuth: true });
    expect(screen.getByText("로그인이 필요한 서비스입니다")).toBeInTheDocument();
    expect(screen.queryByText(DIRECTORY[0].name)).not.toBeInTheDocument();
  });

  it("로그인하면 교적부 명부(/church/members)를 불러와 목록을 보여준다", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com", name: "홍길동" }));
    const { container } = renderWithChurch(<Gyojeokbu />, { withAuth: true });

    const table = await screen.findByRole("table");
    expect(within(container.querySelector("table") ?? table).getByText(DIRECTORY[0].name)).toBeInTheDocument();
    expect(api.get).toHaveBeenCalledWith("/church/members");
  });

  it("데스크톱 표에 전화번호 컬럼이 있고, 값이 없으면 '-'로 표시된다", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com", name: "홍길동" }));
    api.get.mockResolvedValue({
      data: { data: [{ ...DIRECTORY[0], phone: "010-1234-5678" }, DIRECTORY[1]] },
    });
    const { container } = renderWithChurch(<Gyojeokbu />, { withAuth: true });

    const table = within((await screen.findByRole("table")) ?? container.querySelector("table"));
    expect(table.getByText("전화번호")).toBeInTheDocument();
    expect(table.getByText("010-1234-5678")).toBeInTheDocument();
    // DIRECTORY[1](이수진)에는 phone이 없으므로 "-"로 표시된다.
    const row = table.getByText("이수진").closest("tr");
    expect(within(row).getByText("-")).toBeInTheDocument();
  });

  it("데스크톱 표의 전화번호를 누르면 클립보드에 복사되고 토스트가 뜬다(상세로 이동하지 않음)", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com", name: "홍길동" }));
    api.get.mockResolvedValue({
      data: { data: [{ ...DIRECTORY[0], phone: "010-1234-5678" }] },
    });
    const user = userEvent.setup();
    const writeText = vi.fn().mockResolvedValue(undefined);
    Object.defineProperty(navigator, "clipboard", {
      value: { writeText },
      writable: true,
      configurable: true,
    });
    renderWithChurch(<Gyojeokbu />, { withAuth: true });

    await user.click(await screen.findByText("010-1234-5678"));

    expect(writeText).toHaveBeenCalledWith("010-1234-5678");
    expect(await screen.findByText("전화번호가 복사되었습니다")).toBeInTheDocument();
  });

  it("모바일 카드에는 전화 걸기 버튼이 없다", async () => {
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com", name: "홍길동" }));
    api.get.mockResolvedValue({
      data: { data: [{ ...DIRECTORY[0], phone: "010-1234-5678" }] },
    });
    renderWithChurch(<Gyojeokbu />, { withAuth: true });
    await screen.findByRole("table");

    expect(screen.queryByLabelText("김민수에게 전화 걸기")).not.toBeInTheDocument();
  });
});

describe("Gyojeokbu — 검색·필터", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
    api.get.mockResolvedValue({ data: { data: DIRECTORY } });
  });

  it("이름으로 검색하면 해당 교인만 표시된다", async () => {
    const { container } = renderWithChurch(<Gyojeokbu />, { withAuth: true });
    await screen.findByRole("table");

    const input = screen.getByPlaceholderText("이름, 구역 등으로 검색");
    fireEvent.change(input, { target: { value: "김하은" } });

    const table = container.querySelector("table");
    expect(within(table).getByText("김하은")).toBeInTheDocument();
    expect(within(table).queryByText("김민수")).not.toBeInTheDocument();
  });

  it("검색 결과가 없으면 안내 문구가 표시된다", async () => {
    renderWithChurch(<Gyojeokbu />, { withAuth: true });
    await screen.findByRole("table");

    const input = screen.getByPlaceholderText("이름, 구역 등으로 검색");
    fireEvent.change(input, { target: { value: "존재하지않는이름12345" } });

    expect(screen.getAllByText("검색 결과가 없습니다.").length).toBeGreaterThan(0);
  });

  it("검색 없이 분류 칩만 눌렀는데 해당 교인이 없으면, 검색 문구가 아니라 분류 전용 문구가 뜬다", async () => {
    const user = userEvent.setup();
    renderWithChurch(<Gyojeokbu />, { withAuth: true });
    await screen.findByRole("table");

    // DIRECTORY에는 "안수집사"가 없다.
    await user.click(screen.getAllByRole("button", { name: "안수집사" })[0]);

    expect(screen.getAllByText("등록된 안수집사 교인이 없습니다.").length).toBeGreaterThan(0);
    expect(screen.queryByText("검색 결과가 없습니다.")).not.toBeInTheDocument();
    expect(screen.queryByText("이름, 구역, 부서, 소그룹명을 다시 확인해 주세요.")).not.toBeInTheDocument();
  });

  it("구역 필터 칩은 실제 명부에 있는 구역만 동적으로 보여주고, 선택하면 해당 구역만 표시된다", async () => {
    const user = userEvent.setup();
    const { container } = renderWithChurch(<Gyojeokbu />, { withAuth: true });
    await screen.findByRole("table");

    await user.click(screen.getAllByRole("button", { name: "1구역" })[0]);

    const table = container.querySelector("table");
    expect(within(table).getByText("김민수")).toBeInTheDocument();
    expect(within(table).getByText("이수진")).toBeInTheDocument();
    expect(within(table).queryByText("김하은")).not.toBeInTheDocument();
  });

  it("명부 조회에 실패하면 안내 문구를 보여준다(재시도 버튼 없음)", async () => {
    api.get.mockRejectedValueOnce(new Error("network"));
    renderWithChurch(<Gyojeokbu />, { withAuth: true });

    expect(await screen.findByText("교적부를 불러오지 못했습니다.")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "다시 시도" })).not.toBeInTheDocument();
  });
});

describe("Gyojeokbu — 페이지네이션·전화번호 형식", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    localStorage.setItem("user", JSON.stringify({ email: "test@togather.com" }));
  });

  it("전화번호는 11자리 숫자를 010-xxxx-xxxx 형식으로 보여준다", async () => {
    api.get.mockResolvedValue({
      data: { data: [{ ...DIRECTORY[0], phone: "01012345678" }] },
    });
    renderWithChurch(<Gyojeokbu />, { withAuth: true });

    expect(await screen.findByText("010-1234-5678")).toBeInTheDocument();
  });

  it("모바일 카드 목록도 데스크톱과 같은 페이지네이션으로 나뉜다", async () => {
    const many = Array.from({ length: 9 }, (_, i) => ({
      id: `m${i}`,
      name: `교인${i}`,
      role: "집사",
      region: "1구역",
    }));
    api.get.mockResolvedValue({ data: { data: many } });
    renderWithChurch(<Gyojeokbu />, { withAuth: true });
    await screen.findByRole("table");

    expect(screen.getAllByRole("button", { name: /교인\d/ })).toHaveLength(8);

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "2" }));

    expect(screen.getAllByRole("button", { name: /교인\d/ })).toHaveLength(1);
  });
});
