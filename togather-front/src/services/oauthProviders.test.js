import { describe, it, expect, afterEach, vi } from "vite-plus/test";
import { getOAuthAuthorizeUrl, getOAuthRedirectUri } from "./oauthProviders";

describe("oauthProviders", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("kakao authorize URL에 client_id/redirect_uri/state를 담는다", () => {
    vi.stubEnv("VITE_KAKAO_OAUTH_CLIENT_ID", "kakao-client-id");
    const url = new URL(getOAuthAuthorizeUrl("kakao", "state-123"));

    expect(url.origin + url.pathname).toBe(
      "https://kauth.kakao.com/oauth/authorize",
    );
    expect(url.searchParams.get("client_id")).toBe("kakao-client-id");
    expect(url.searchParams.get("redirect_uri")).toBe(getOAuthRedirectUri());
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("state")).toBe("state-123");
  });

  it("google authorize URL은 openid email profile + 전화번호/생일 People API scope를 포함한다", () => {
    vi.stubEnv(
      "VITE_GOOGLE_OAUTH_CLIENT_ID",
      "google-client-id.apps.googleusercontent.com",
    );
    const url = new URL(getOAuthAuthorizeUrl("google", "state-abc"));

    expect(url.origin + url.pathname).toBe(
      "https://accounts.google.com/o/oauth2/v2/auth",
    );
    expect(url.searchParams.get("client_id")).toBe(
      "google-client-id.apps.googleusercontent.com",
    );
    expect(url.searchParams.get("scope")).toBe(
      "openid email profile https://www.googleapis.com/auth/user.phonenumbers.read https://www.googleapis.com/auth/user.birthday.read",
    );
  });

  it("naver authorize URL을 구성한다", () => {
    vi.stubEnv("VITE_NAVER_OAUTH_CLIENT_ID", "naver-client-id");
    const url = new URL(getOAuthAuthorizeUrl("naver", "state-xyz"));

    expect(url.origin + url.pathname).toBe(
      "https://nid.naver.com/oauth2.0/authorize",
    );
    expect(url.searchParams.get("client_id")).toBe("naver-client-id");
  });

  it("알 수 없는 provider는 에러를 던진다", () => {
    expect(() => getOAuthAuthorizeUrl("facebook", "state")).toThrow();
  });

  it("미설정 client ID와 Google API 키는 인증 URL로 보내지 않는다", () => {
    vi.stubEnv("VITE_NAVER_OAUTH_CLIENT_ID", "");
    expect(() => getOAuthAuthorizeUrl("naver", "state")).toThrow("준비 중");
    vi.stubEnv("VITE_GOOGLE_OAUTH_CLIENT_ID", "AIza-example-api-key");
    expect(() => getOAuthAuthorizeUrl("google", "state")).toThrow("준비 중");
  });
});
