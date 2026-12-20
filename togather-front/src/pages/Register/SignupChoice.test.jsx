import { describe, it, expect, vi, beforeEach, afterEach } from "vite-plus/test";
import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { renderWithChurch } from "@/test/renderWithChurch";
import SignupChoice from "./SignupChoice";

describe("SignupChoice — 회원가입 방법 선택", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    sessionStorage.clear();
    vi.stubEnv("VITE_KAKAO_OAUTH_CLIENT_ID", "test-kakao-id");
  });
  afterEach(() => vi.unstubAllEnvs());

  it("카카오/구글/네이버/일반 회원가입이 전부 세로로 쌓인 버튼으로 보인다", () => {
    renderWithChurch(<SignupChoice />, { withRouter: true });

    const buttons = [
      screen.getByRole("button", { name: "카카오로 시작하기" }),
      screen.getByRole("button", { name: "구글로 시작하기" }),
      screen.getByRole("button", { name: "네이버로 시작하기" }),
    ];
    const generalLink = screen.getByRole("link", { name: "일반 회원가입" });

    buttons.forEach((btn) => expect(btn.className).toContain("w-full"));
    expect(generalLink.className).toContain("w-full");
    expect(generalLink).toHaveAttribute("href", "/register/form");
  });

  it("소셜 버튼을 누르면 세션에 state/provider를 저장하고 해당 provider의 인증 페이지로 이동한다", async () => {
    const user = userEvent.setup();
    delete window.location;
    window.location = { href: "" };
    renderWithChurch(<SignupChoice />, { withRouter: true });

    await user.click(screen.getByRole("button", { name: "카카오로 시작하기" }));

    expect(sessionStorage.getItem("oauth_provider")).toBe("kakao");
    expect(sessionStorage.getItem("oauth_state")).toBeTruthy();
    expect(window.location.href).toContain("kauth.kakao.com");
  });

  it("준비 중인 공급자는 이동하거나 인증 state를 남기지 않고 안내한다", async () => {
    vi.stubEnv("VITE_GOOGLE_OAUTH_CLIENT_ID", "");
    renderWithChurch(<SignupChoice />, { withRouter: true });
    await userEvent.click(screen.getByRole("button", { name: "구글로 시작하기" }));
    expect(screen.getByRole("alert")).toHaveTextContent("구글 로그인은 준비 중");
    expect(sessionStorage.getItem("oauth_state")).toBeNull();
    expect(sessionStorage.getItem("oauth_provider")).toBeNull();
  });
});
