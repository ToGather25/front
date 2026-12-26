import { createContext, useContext, useEffect, useState } from "react";
import { useNavigate } from "react-router";
import api from "@/services/api";
import { getOAuthRedirectUri } from "@/services/oauthProviders";

export const authContext = createContext(null);

export function useAuth() {
  return useContext(authContext);
}

export function AuthProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(
    JSON.parse(localStorage.getItem("user")),
  );
  const [autoLoginAttempted, setAutoLoginAttempted] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    if (currentUser) {
      localStorage.setItem("user", JSON.stringify(currentUser));
    } else {
      localStorage.removeItem("user");
    }
  }, [currentUser]);

  useEffect(() => {
    const attemptAutoLogin = async () => {
      if (autoLoginAttempted || currentUser) return;

      try {
        const shouldAutoLogin = import.meta.env.VITE_AUTO_LOGIN === "true";
        const useMockLogin = import.meta.env.VITE_USE_MOCK_LOGIN === "true";

        if (shouldAutoLogin) {
          if (useMockLogin) {
            // Mock 자동 로그인
            const mockUser = {
              id: "mock-user-1",
              email: "okgil@gmail.com",
              username: "okgil",
              isAdmin: false,
              createdAt: new Date().toISOString(),
            };
            setCurrentUser(mockUser);
            localStorage.setItem("token", "mock-token-" + Date.now());
            localStorage.setItem("refreshToken", "mock-refresh-" + Date.now());
          } else {
            // 실제 API 자동 로그인
            const res = await api.post("/auth/login", {
              email: "okgil@gmail.com",
              password: "togather",
            });
            const user = res.data.data;
            setCurrentUser(user);
            localStorage.setItem("token", res.data.token);
            if (res.data.refreshToken)
              localStorage.setItem("refreshToken", res.data.refreshToken);
          }
        }
      } catch (error) {
        console.error("[AuthProvider] Auto-login failed:", error);
      } finally {
        setAutoLoginAttempted(true);
      }
    };

    attemptAutoLogin();
  }, [autoLoginAttempted, currentUser]);

  async function login({ email, password }) {
    // Mock 모드 (백엔드 없이 테스트용)
    const useMockLogin = import.meta.env.VITE_USE_MOCK_LOGIN === "true";

    if (useMockLogin) {
      const mockUser = {
        id: "mock-user-1",
        email: email,
        username: email.split("@")[0],
        isAdmin: email.includes("admin"),
        createdAt: new Date().toISOString(),
      };
      setCurrentUser(mockUser);
      localStorage.setItem("token", "mock-token-" + Date.now());
      localStorage.setItem("refreshToken", "mock-refresh-" + Date.now());
      void navigate(mockUser.isAdmin ? "/admin" : "/");
      return;
    }

    // 실제 API 호출
    const res = await api.post("/auth/login", { email, password });
    const user = res.data.data;
    setCurrentUser(user);
    localStorage.setItem("token", res.data.token);
    if (res.data.refreshToken)
      localStorage.setItem("refreshToken", res.data.refreshToken);
    void navigate(user.isAdmin ? "/admin" : "/");
  }

  /**
   * 소셜 로그인 — OAuthCallback.jsx가 provider의 authorization code를 받아 호출한다.
   * `/auth/oauth/{provider}`는 다른 인증 API와 달리 ApiResponse 봉투({success,data}) 없는
   * flat 응답이다(oauth-design.md) — res.data를 그대로 쓴다.
   * @param {"kakao"|"google"|"naver"} provider
   * @param {string} code
   * @returns {Promise<{status:"LOGIN"}|{status:"REGISTRATION_REQUIRED", provider:string,
   *   registrationTicket:string, registrationTicketExpiresIn:number, name:string, email:string|null,
   *   phone?:string, birthdate?:string}>} phone/birthdate는 구글 People API 동의가 있을 때만 옴
   */
  async function oauthLogin(provider, code, state) {
    const res = await api.post(`/auth/oauth/${provider}`, {
      code,
      redirectUri: getOAuthRedirectUri(),
      ...(state ? { state } : {}),
    });
    const data = res.data;
    if (data.status === "LOGIN") {
      setCurrentUser(data);
      localStorage.setItem("token", data.token);
      if (data.refreshToken)
        localStorage.setItem("refreshToken", data.refreshToken);
      void navigate(data.isAdmin ? "/admin" : "/");
      return { status: "LOGIN" };
    }
    return data; // REGISTRATION_REQUIRED — Register.jsx가 이어서 처리
  }

  async function register(payload) {
    const res = await api.post("/auth/register", payload);
    return res.data.data;
  }

  /**
   * 소셜 가입 — oauthLogin이 REGISTRATION_REQUIRED를 반환했을 때 Register.jsx가 호출한다.
   * 승인되면 일반 가입과 마찬가지로 계정이 즉시 만들어지지만, 교적부 상세정보 입력(완결)을 마치기 전까지는
   * 로그인(소셜 버튼 포함)이 막힌다.
   * @param {"kakao"|"google"|"naver"} provider
   * @param {{registrationTicket:string, name:string, birthdate:string, phone:string, email:string,
   *   isNewcomer:boolean, agreePrivacy:boolean}} payload - 신원은 서버 서명 티켓으로만
   *   검증한다(providerUserId를 클라이언트가 보내는 방식은 쓰지 않음).
   */
  async function oauthRegister(provider, payload) {
    const res = await api.post(`/auth/oauth/${provider}/register`, payload);
    return res.data.data;
  }

  /**
   * 가입 완결 — 승인 메일의 링크(token)로 들어와 교적부 상세정보를 입력하면 로그인이 열린다.
   * @param {{token:string, role?:string, region?:string, department?:string, smallGroup?:string,
   *   address?:string, baptismDate?:string}} payload
   */
  async function completeRegistration(payload) {
    const res = await api.post("/auth/register/complete", payload);
    return res.data;
  }

  function logout() {
    // 로컬 상태 정리를 먼저 하고 서버 알림은 백그라운드로 보낸다 — 원래는
    // API 응답을 기다린 뒤에야 화면이 바뀌어서, 응답이 느리면 첫 클릭이
    // 아무 반응 없는 것처럼 보이고(실제로는 처리 중) 사용자가 재차 눌러야
    // 했다. 이 호출은 어차피 실패해도 무시하는 best-effort라 기다릴 이유가 없다.
    const refreshToken = localStorage.getItem("refreshToken");
    setCurrentUser(null);
    localStorage.clear();
    void navigate("/");
    api.post("/auth/logout", { refreshToken }).catch(() => {
      // best-effort — 실패해도 로컬 상태는 이미 정리됨
    });
  }

  return (
    <authContext.Provider
      value={{
        currentUser,
        setCurrentUser,
        login,
        oauthLogin,
        logout,
        register,
        oauthRegister,
        completeRegistration,
      }}
    >
      {children}
    </authContext.Provider>
  );
}
