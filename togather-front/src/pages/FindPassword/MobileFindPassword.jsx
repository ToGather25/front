import { useState } from "react";
import { useNavigate } from "react-router";
import { sendPasswordResetEmail } from "@/services/accountRecoveryService";
import { maskEmail } from "@/utils/accountRecovery";
import { OAUTH_PROVIDER_NAMES } from "@/services/oauthProviders";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import RecoveryTabs from "@/components/accountRecovery/RecoveryTabs";

const inputCls =
  "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-4 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";
const labelCls = "block text-body-4 font-semibold text-grey-8 mb-1.5";

export default function MobileFindPassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);
  const [step, setStep] = useState("form"); // form | sent
  const [sentTo, setSentTo] = useState(null); // { provider, email }

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      setSentTo(await sendPasswordResetEmail(form));
      setStep("sent");
    } catch (err) {
      setError(
        err?.response?.status === 404
          ? "일치하는 계정을 찾을 수 없습니다. 이메일과 휴대폰 번호를 확인해 주세요."
          : "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  if (step === "sent") {
    return (
      <div className="pb-28">
        <MobilePageHeader title="" onBack={() => navigate("/login")} />
        <div className="px-5 pt-16 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-blue-9 flex items-center justify-center mb-5">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-1.5">재설정 메일을 보냈어요</h2>
          <p className="text-body-5 text-grey-5 leading-relaxed mb-4">
            메일함에서 링크를 열어 새 비밀번호를 설정해 주세요.
          </p>
          <div className="w-full bg-grey-1 rounded-xl py-5">
            <p className="text-sub-tit-5 font-bold text-grey-10">{maskEmail(sentTo?.email)}</p>
            {sentTo?.provider && (
              <p className="text-body-5 text-grey-5 mt-1 px-4">
                {OAUTH_PROVIDER_NAMES[sentTo.provider]} 계정으로 가입 · 설정하면 이메일로도 로그인할 수 있어요
              </p>
            )}
          </div>
        </div>
        <div className="fixed bottom-0 left-0 right-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 bg-white border-t border-grey-2">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="w-full py-3.5 rounded-xl bg-blue-9 text-white text-body-3 font-semibold hover:bg-blue-10 transition-colors"
          >
            로그인으로 돌아가기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <MobilePageHeader title="이메일/비밀번호 찾기" onBack={() => navigate("/login")} />
      <RecoveryTabs active="password" />
      <form onSubmit={handleSubmit} className="px-5 pt-6 flex flex-col gap-5">
        <h2 className="text-sub-tit-4 font-bold text-grey-11 leading-snug">
          가입할 때 등록한
          <br />
          이메일과 휴대폰 번호를 입력해 주세요
        </h2>

        <div>
          <label htmlFor="find-password-m-email" className={labelCls}>이메일</label>
          <input
            id="find-password-m-email"
            name="email"
            type="email"
            value={form.email}
            onChange={handleChange}
            placeholder="example@email.com"
            required
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="find-password-m-phone" className={labelCls}>휴대폰 번호</label>
          <input
            id="find-password-m-phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="010-0000-0000"
            required
            className={inputCls}
          />
        </div>

        {error && <p className="text-body-5 text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={submitting}
          className="fixed bottom-0 left-0 right-0 mx-5 mb-[calc(1.25rem+env(safe-area-inset-bottom))] py-3.5 rounded-xl bg-blue-7 text-white text-btn-normal font-bold hover:bg-blue-8 disabled:bg-grey-3 transition-colors"
        >
          {submitting ? "확인 중..." : "재설정 메일 받기"}
        </button>
      </form>
    </div>
  );
}
