import { describe, it, expect, beforeEach, vi } from "vite-plus/test";
import { screen, waitFor } from "@testing-library/react";
import { Routes, Route } from "react-router";
import { renderWithChurch } from "@/test/renderWithChurch";
import OAuthCallback from "./OAuthCallback";

vi.mock("@/services/api", () => ({
  default: { get: vi.fn(), post: vi.fn() },
}));

import api from "@/services/api";

function renderCallback(query) {
  return renderWithChurch(
    <Routes>
      <Route path="/login/oauth/callback" element={<OAuthCallback />} />
      <Route path="/register/form" element={<div>가입 폼 진입 확인용 마커</div>} />
    </Routes>,
    { withAuth: true, initialEntries: [`/login/oauth/callback${query}`] },
  );
}

describe("OAuthCallback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
    sessionStorage.clear();
  });

  it("세션에 저장된 state와 URL의 state가 다르면 로그인을 시도하지 않고 에러를 보여준다", async () => {
    sessionStorage.setItem("oauth_state", "expected-state");
    sessionStorage.setItem("oauth_provider", "kakao");
    renderCallback("?code=abc123&state=tampered-state");

    // 메시지에 "\n"이 들어 있어 화면에선 whitespace-pre-line으로 줄바꿈되지만,
    // RTL의 기본 정규화는 공백을 한 칸으로 합치므로 매칭 문자열은 공백으로 적는다.
    expect(
      await screen.findByText("로그인 요청이 올바르지 않거나 만료되었습니다. 다시 시도해 주세요."),
    ).toBeInTheDocument();
    expect(api.post).not.toHaveBeenCalled();
  });

  it("state가 일치하고 LOGIN 응답이면 토큰을 저장한다", async () => {
    sessionStorage.setItem("oauth_state", "match-state");
    sessionStorage.setItem("oauth_provider", "google");
    // /auth/oauth/{provider}는 ApiResponse 봉투 없는 flat 응답이다(oauth-design.md).
    api.post.mockResolvedValue({
      data: { status: "LOGIN", token: "access-token", refreshToken: "refresh-token", isAdmin: false },
    });
    renderCallback("?code=abc123&state=match-state");

    await waitFor(() => expect(localStorage.getItem("token")).toBe("access-token"));
    expect(api.post).toHaveBeenCalledWith("/auth/oauth/google", {
      code: "abc123",
      redirectUri: expect.stringContaining("/login/oauth/callback"),
      state: "match-state",
    });
  });

  it("REGISTRATION_REQUIRED 응답이면 가입 방법 선택 화면 없이 바로 가입 폼으로 이동한다", async () => {
    sessionStorage.setItem("oauth_state", "match-state");
    sessionStorage.setItem("oauth_provider", "naver");
    api.post.mockResolvedValue({
      data: {
        status: "REGISTRATION_REQUIRED",
        provider: "naver",
        registrationTicket: "signed-ticket-1",
        registrationTicketExpiresIn: 300,
        name: "홍길동",
        email: null,
      },
    });
    renderCallback("?code=abc123&state=match-state");

    expect(await screen.findByText("가입 폼 진입 확인용 마커")).toBeInTheDocument();
    expect(api.post).toHaveBeenCalledWith("/auth/oauth/naver", {
      code: "abc123",
      redirectUri: expect.stringContaining("/login/oauth/callback"),
      state: "match-state",
    });
  });
});
