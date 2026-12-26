/**
 * 소셜 로그인(카카오/구글/네이버) authorize URL 구성.
 * 토큰 교환은 백엔드(POST /auth/oauth/{provider})가 하고, 프론트는 사용자를 각 provider의
 * 인증 페이지로 보내는 역할만 한다(docs/oauth-design.md "백엔드 코드-교환 방식").
 */

export const OAUTH_PROVIDER_NAMES = {
  kakao: "카카오",
  google: "구글",
  naver: "네이버",
};

export const OAUTH_REDIRECT_PATH = "/login/oauth/callback";

export function getOAuthRedirectUri() {
  return `${window.location.origin}${OAUTH_REDIRECT_PATH}`;
}

function buildAuthorizeUrl(base, params) {
  const url = new URL(base);
  for (const [key, value] of Object.entries(params))
    url.searchParams.set(key, value);
  return url.toString();
}

/**
 * @param {"kakao"|"google"|"naver"} provider
 * @param {string} state - CSRF 방지용 1회성 랜덤 값(세션스토리지에 저장해 콜백에서 비교)
 */
export function getOAuthAuthorizeUrl(provider, state) {
  const clientIds = {
    kakao: import.meta.env.VITE_KAKAO_OAUTH_CLIENT_ID,
    google: import.meta.env.VITE_GOOGLE_OAUTH_CLIENT_ID,
    naver: import.meta.env.VITE_NAVER_OAUTH_CLIENT_ID,
  };
  if (!(provider in clientIds))
    throw new Error(`지원하지 않는 소셜 로그인 provider: ${provider}`);
  const clientId = clientIds[provider]?.trim();
  if (
    !clientId ||
    (provider === "google" && !clientId.endsWith(".apps.googleusercontent.com"))
  ) {
    throw new Error(
      `${OAUTH_PROVIDER_NAMES[provider]} 로그인은 준비 중입니다. 일반 로그인을 이용해 주세요.`,
    );
  }
  const redirectUri = getOAuthRedirectUri();
  switch (provider) {
    case "kakao":
      return buildAuthorizeUrl("https://kauth.kakao.com/oauth/authorize", {
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        state,
      });
    case "google":
      return buildAuthorizeUrl("https://accounts.google.com/o/oauth2/v2/auth", {
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        // phonenumbers/birthday는 People API 전용 scope — 승인 전에는 구글이 동의 화면 자체를
        // 안 띄우거나 값을 안 주지만, 요청해 둬도 다른 scope 동작에는 영향 없다.
        scope:
          "openid email profile https://www.googleapis.com/auth/user.phonenumbers.read https://www.googleapis.com/auth/user.birthday.read",
        state,
      });
    case "naver":
      return buildAuthorizeUrl("https://nid.naver.com/oauth2.0/authorize", {
        client_id: clientId,
        redirect_uri: redirectUri,
        response_type: "code",
        state,
      });
    default:
      throw new Error(`지원하지 않는 소셜 로그인 provider: ${provider}`);
  }
}
