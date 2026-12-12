import { Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import googleIcon from "@/assets/oAuth/google.png";
import kakaoIcon from "@/assets/oAuth/kakao.png";
import naverIcon from "@/assets/oAuth/naver.png";
import { getOAuthAuthorizeUrl } from "@/services/oauthProviders";

const OAUTH_PROVIDERS = [
  { key: "kakao", name: "카카오", icon: kakaoIcon },
  { key: "google", name: "구글", icon: googleIcon },
  { key: "naver", name: "네이버", icon: naverIcon },
];

/** 회원가입 진입점 — 소셜(카카오/구글/네이버)로 가입할지, 일반 회원가입으로 갈지 먼저 고른다. */
export default function SignupChoice() {
  const { church } = useChurch();

  function handleOAuthClick(providerKey) {
    const state = crypto.randomUUID();
    sessionStorage.setItem("oauth_state", state);
    sessionStorage.setItem("oauth_provider", providerKey);
    window.location.href = getOAuthAuthorizeUrl(providerKey, state);
  }

  return (
    <div>
      <MobilePageHeader title="회원가입" className="md:hidden" />
      <div className="min-h-[var(--h-viewport-minus-header)] flex items-center justify-center px-6 py-10">
        <div className="w-full max-w-sm">
          <div className="hidden md:block text-center mb-10">
            <h1 className="text-headline-5 font-bold text-grey-11 mb-2">회원가입</h1>
            <p className="text-body-3 text-grey-6">
              {church?.name ?? "교회"} 성도이신가요? 원하시는 방법으로 가입해 주세요.
            </p>
          </div>

          <div className="flex flex-col gap-3">
            {OAUTH_PROVIDERS.map((provider) => (
              <button
                key={provider.key}
                type="button"
                onClick={() => handleOAuthClick(provider.key)}
                className="w-full flex items-center justify-center gap-2.5 py-3.5 rounded-xl border border-bluegrey-3 text-body-3 font-semibold text-grey-9 hover:bg-grey-1 active:scale-[0.99] transition-all"
              >
                <img src={provider.icon} alt="" className="w-5 h-5 rounded-full object-cover" />
                {provider.name}로 시작하기
              </button>
            ))}

            <div className="flex items-center gap-3 my-2">
              <div className="flex-1 h-px bg-grey-2" />
              <span className="text-body-5 text-grey-5">또는</span>
              <div className="flex-1 h-px bg-grey-2" />
            </div>

            <Link
              to="/register/form"
              className="w-full text-center py-3.5 rounded-xl bg-blue-7 text-white text-body-3 font-semibold hover:bg-blue-8 transition-colors"
            >
              일반 회원가입
            </Link>
          </div>

          <p className="flex justify-center items-center gap-1.5 mt-10 text-body-4 text-grey-7">
            이미 계정이 있으신가요?
            <Link to="/login" className="text-blue-12 font-semibold hover:underline transition-colors">
              로그인
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
}
