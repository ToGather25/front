import { useEffect, useRef, useState } from "react";
import { useNavigate, useSearchParams, Link } from "react-router";
import { useAuth } from "@/contexts/auth";
import { getErrorMessage } from "@/utils/apiErrors";

/**
 * 소셜 로그인 provider(카카오/구글/네이버)가 인증 후 돌려보내는 콜백 페이지.
 * Login.jsx가 리다이렉트 전에 심어둔 sessionStorage의 state/provider와 비교해 CSRF를
 * 막고, 일치하면 code를 백엔드로 넘겨 로그인을 완료하거나 가입 화면으로 보낸다.
 */
export default function OAuthCallback() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { oauthLogin } = useAuth();
  const [error, setError] = useState(null);
  const ranRef = useRef(false);

  useEffect(() => {
    // StrictMode 이중 렌더/재마운트로 code가 두 번 교환되는 걸 막는다 — authorization
    // code는 1회성이라 두 번째 호출은 provider 쪽에서 실패한다.
    if (ranRef.current) return;
    ranRef.current = true;

    const code = searchParams.get("code");
    const returnedState = searchParams.get("state");
    const expectedState = sessionStorage.getItem("oauth_state");
    const provider = sessionStorage.getItem("oauth_provider");
    sessionStorage.removeItem("oauth_state");
    sessionStorage.removeItem("oauth_provider");

    if (!code || !provider || !returnedState || returnedState !== expectedState) {
      setError("로그인 요청이 올바르지 않거나 만료되었습니다.\n다시 시도해 주세요.");
      return;
    }

    oauthLogin(provider, code, returnedState)
      .then((result) => {
        if (result.status === "REGISTRATION_REQUIRED") {
          // 이미 가입 방법(이 provider)을 고른 뒤라 선택 화면(/register)을 다시 거치지
          // 않고, oauth 정보를 들고 바로 입력 폼(/register/form)으로 보낸다.
          navigate("/register/form", { state: { oauth: result }, replace: true });
        }
        // LOGIN이면 oauthLogin이 이미 navigate 처리
      })
      .catch((err) => setError(getErrorMessage(err)));
  }, [searchParams, oauthLogin, navigate]);

  return (
    <div className="min-h-[var(--h-viewport-minus-header)] flex items-center justify-center px-6">
      {error ? (
        <div className="w-full max-w-sm text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-5">
            <svg
              width="24"
              height="24"
              viewBox="0 0 24 24"
              fill="none"
              stroke="#ef4444"
              strokeWidth="2.5"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <circle cx="12" cy="12" r="10" />
              <line x1="12" y1="8" x2="12" y2="12" />
              <line x1="12" y1="16" x2="12.01" y2="16" />
            </svg>
          </div>
          <p className="text-body-3 md:text-body-1 font-bold text-grey-11 mb-10 whitespace-pre-line">
            {error}
          </p>
          <Link
            to="/login"
            className="inline-block w-2/3 md:w-full py-2.5 md:py-3.5 bg-blue-7 text-white rounded-xl text-body-5 md:text-body-4 md:text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
          >
            로그인으로 돌아가기
          </Link>
        </div>
      ) : (
        <p className="text-body-3 text-grey-6">로그인 처리 중입니다...</p>
      )}
    </div>
  );
}
