import { useState } from "react";
import { Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { sendPasswordResetEmail } from "@/services/accountRecoveryService";
import { maskEmail } from "@/utils/accountRecovery";
import { OAUTH_PROVIDER_NAMES } from "@/services/oauthProviders";
import RecoveryTabs from "@/components/accountRecovery/RecoveryTabs";
import MobileFindPassword from "./MobileFindPassword";

export default function FindPassword() {
  const { church } = useChurch();
  const [form, setForm] = useState({ email: "", phone: "" });
  const [status, setStatus] = useState("idle"); // idle | submitting | sent
  const [sentTo, setSentTo] = useState(null); // { provider, email }
  const [error, setError] = useState(null);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setStatus("submitting");
    try {
      setSentTo(await sendPasswordResetEmail(form));
      setStatus("sent");
    } catch (err) {
      setStatus("idle");
      setError(
        err?.response?.status === 404
          ? "일치하는 계정을 찾을 수 없습니다. 이메일과 휴대폰 번호를 확인해 주세요."
          : "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    }
  };

  const inputCls =
    "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";

  return (
    <>
      <div className="md:hidden">
        <MobileFindPassword />
      </div>
      <div className="hidden md:flex min-h-[var(--h-viewport-minus-header)]">
      {/* 왼쪽 브랜드 패널 */}
      <div className="hidden lg:flex lg:w-[45%] bg-blue-9 flex-col justify-between p-14 relative overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10 via-blue-9 to-blue-7 opacity-90" />

        <div className="relative">
          <h1 className="text-headline-4 font-bold text-white mb-3">
            {church?.name ?? "ToGather"}
          </h1>
          <p className="text-body-2 text-white/70 leading-relaxed">
            안전한 계정 관리를 위해
            <br />
            본인 확인 후 재설정을 도와드려요
          </p>
        </div>
      </div>

      {/* 오른쪽 폼 영역 */}
      <div className="flex-1 flex items-center justify-center bg-white px-8 py-12">
        <div className="w-full max-w-md">
          {status === "sent" ? (
            <div className="text-center">
              <div className="w-16 h-16 rounded-full bg-blue-1 flex items-center justify-center mx-auto mb-6">
                <svg
                  width="28"
                  height="28"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="#3B5280"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </div>
              <h2 className="text-headline-5 font-bold text-grey-11 mb-3">
                재설정 메일을 보냈습니다
              </h2>
              <p className="text-body-3 text-grey-6 leading-relaxed mb-6">
                아래 주소로 비밀번호 재설정 메일을 보냈어요.
                <br />
                메일함에서 링크를 열어 새 비밀번호를 설정해 주세요.
              </p>
              <p className="text-sub-tit-3 font-bold text-blue-7 bg-blue-1 rounded-xl py-4 mb-2">
                {maskEmail(sentTo?.email)}
              </p>
              {sentTo?.provider && (
                <p className="text-body-4 text-grey-6 mb-6">
                  {OAUTH_PROVIDER_NAMES[sentTo.provider]} 계정으로 가입하셨어요. 메일로 비밀번호를
                  설정하면 다음부터 이메일로도 로그인할 수 있어요.
                </p>
              )}
              <Link
                to="/login"
                className={`inline-block w-full py-3.5 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 transition-colors ${sentTo?.provider ? "" : "mt-2"}`}
              >
                로그인으로 돌아가기
              </Link>
            </div>
          ) : (
            <>
              <RecoveryTabs active="password" />
              <div className="mt-8 mb-10">
                <h2 className="text-headline-5 font-bold text-grey-11 mb-2">비밀번호 찾기</h2>
                <p className="text-body-3 text-grey-6">
                  가입 시 등록한 이메일과 휴대폰 번호를 입력해 주세요.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div>
                  <label htmlFor="find-password-email" className="block text-body-4 font-semibold text-grey-8 mb-1.5">이메일</label>
                  <input
                    id="find-password-email"
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label htmlFor="find-password-phone" className="block text-body-4 font-semibold text-grey-8 mb-1.5">휴대폰 번호</label>
                  <input
                    id="find-password-phone"
                    name="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="010-0000-0000"
                    className={inputCls}
                  />
                </div>

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-body-4 text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={status === "submitting"}
                  className="w-full py-3.5 mt-1 bg-blue-7 text-white rounded-xl text-btn-normal font-bold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                >
                  {status === "submitting" ? "확인 중..." : "재설정 메일 받기"}
                </button>
              </form>

              <p className="text-center text-body-4 text-grey-6 mt-8 border-t border-grey-2 pt-6">
                <Link to="/login" className="text-blue-7 hover:underline font-semibold">
                  로그인으로 돌아가기
                </Link>
              </p>
            </>
          )}
        </div>
      </div>
      </div>
    </>
  );
}
