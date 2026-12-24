import { describe, it, expect, vi, beforeEach } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import churchConfig from "@/config/church.config";
import { renderWithChurch } from "@/test/renderWithChurch";
import SignupNext from "./SignupNext";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import api from "@/services/api";

function renderSignupNext(initialEntry) {
  return renderWithChurch(<SignupNext />, { initialEntries: [initialEntry], withAuth: true });
}

const AFFILIATIONS = [
  { id: "p1", type: "POSITION", name: "집사" },
  { id: "d1", type: "DISTRICT", name: "1구역" },
  { id: "dep1", type: "DEPARTMENT", name: "청년부" },
  { id: "s1", type: "SERVICE", name: "찬양팀" },
  { id: "s2", type: "SERVICE", name: "주차봉사" },
];

describe("SignupNext", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    api.get.mockResolvedValue({ data: { data: AFFILIATIONS } });
  });

  it("URL에 token 파라미터가 없으면 잘못된 접근 화면을 보여준다", () => {
    renderSignupNext("/register/next");
    expect(screen.getByText("잘못된 접근입니다")).toBeInTheDocument();
  });

  it("토큰이 있으면 교적부 상세정보 입력 폼을 보여준다", () => {
    renderSignupNext("/register/next?token=test-token&name=홍길동");

    expect(screen.getByText("교적부 정보를 입력해 주세요")).toBeInTheDocument();
    expect(screen.getByLabelText("직분")).toBeInTheDocument();
    expect(screen.getByLabelText("구역")).toBeInTheDocument();
    expect(screen.getByLabelText("부서")).toBeInTheDocument();
    expect(screen.getByText("봉사 (복수 선택)")).toBeInTheDocument();
    expect(screen.getByLabelText("거주지 주소")).toBeInTheDocument();
    expect(screen.getByLabelText("세례일")).toBeInTheDocument();
  });

  it("아무것도 입력하지 않아도(전부 선택) 제출할 수 있고, register/complete를 호출해 완료 화면을 보여준다", async () => {
    api.post.mockResolvedValue({ data: { success: true } });
    const user = userEvent.setup();
    renderSignupNext("/register/next?token=test-token&name=홍길동");

    await user.click(screen.getByRole("button", { name: "입력 완료" }));

    await waitFor(() =>
      expect(
        screen.getByText(`${churchConfig.name}의 일원이 된 것을 축하합니다!`),
      ).toBeInTheDocument(),
    );
    expect(api.post).toHaveBeenCalledWith("/auth/register/complete", {
      token: "test-token",
      role: null,
      region: null,
      department: null,
      smallGroup: null,
      address: null,
      baptismDate: null,
    });
  });

  it("입력한 항목을 함께 보내고, 완료 화면에는 로그인 페이지로 가는 링크만 있다(자동 로그인은 안 한다)", async () => {
    api.post.mockResolvedValue({ data: { success: true } });
    const user = userEvent.setup();
    renderSignupNext("/register/next?token=test-token&name=홍길동");

    await user.selectOptions(await screen.findByLabelText("직분"), "집사");
    await user.selectOptions(screen.getByLabelText("구역"), "1구역");
    await user.type(screen.getByLabelText("거주지 주소"), "서울시 강남구 테헤란로 1");
    await user.type(screen.getByLabelText("상세 주소"), "101동 202호");
    await user.click(screen.getByLabelText("봉사 (복수 선택)"));
    await user.click(screen.getByRole("checkbox", { name: "찬양팀" }));
    await user.click(screen.getByRole("checkbox", { name: "주차봉사" }));
    await user.click(screen.getByRole("button", { name: "입력 완료" }));

    await waitFor(() =>
      expect(api.post).toHaveBeenCalledWith(
        "/auth/register/complete",
        expect.objectContaining({
          token: "test-token",
          role: "집사",
          region: "1구역",
          smallGroup: "찬양팀, 주차봉사",
          address: "서울시 강남구 테헤란로 1 101동 202호",
        }),
      ),
    );
    expect(
      await screen.findByRole("link", { name: "로그인하러 가기" }),
    ).toHaveAttribute("href", "/login");
    expect(api.post).not.toHaveBeenCalledWith("/auth/login", expect.anything());
  });

  it("만료되거나 무효한 토큰(404 SU005)이면 에러 토스트를 보여주고 완료 화면은 뜨지 않는다", async () => {
    api.post.mockRejectedValue({ response: { status: 404, data: { code: "SU005" } } });
    const user = userEvent.setup();
    renderSignupNext("/register/next?token=expired-token&name=홍길동");

    await user.click(screen.getByRole("button", { name: "입력 완료" }));

    await waitFor(() =>
      expect(
        screen.getByText("유효하지 않거나 만료된 링크입니다. 관리팀에 문의해 주세요."),
      ).toBeInTheDocument(),
    );
    expect(
      screen.queryByText(`${churchConfig.name}의 일원이 된 것을 축하합니다!`),
    ).not.toBeInTheDocument();
  });
});
