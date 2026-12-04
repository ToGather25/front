import { useState } from "react";
import { useNavigate } from "react-router";
import { verifyPasswordReset, resetPassword } from "@/services/accountRecoveryService";
import { checkPasswordRules } from "@/utils/accountRecovery";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import RecoveryTabs from "@/components/accountRecovery/RecoveryTabs";
import PhoneVerifyField from "@/components/accountRecovery/PhoneVerifyField";
import eyeIcon from "@/assets/web-icon/eye.svg";
import eyeOffIcon from "@/assets/web-icon/eye-off.svg";

const inputCls =
  "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-4 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";
const labelCls = "block text-body-4 font-semibold text-grey-8 mb-1.5";

const RULES = [
  { key: "hasLetter", label: "영문 포함" },
  { key: "hasNumber", label: "숫자 포함" },
  { key: "hasLength", label: "8자 이상" },
  { key: "hasSpecial", label: "특수문자" },
];

export default function MobileFindPassword() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ email: "", name: "", phone: "" });
  const [verified, setVerified] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState(null);

  const [step, setStep] = useState("verify"); // verify | reset | done
  const [resetToken, setResetToken] = useState(null);

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [resetting, setResetting] = useState(false);

  const rules = checkPasswordRules(newPassword);
  const allRulesPass = Object.values(rules).every(Boolean);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  async function handleVerify(e) {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const { resetToken: token } = await verifyPasswordReset({ email: form.email, phone: form.phone });
      setResetToken(token);
      setStep("reset");
    } catch (err) {
      setError(
        err?.response?.status === 404
          ? "계정 정보를 확인할 수 없습니다. 이메일과 휴대폰 번호를 확인해 주세요."
          : "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    } finally {
      setSubmitting(false);
    }
  }

  async function handleReset(e) {
    e.preventDefault();
    setError(null);
    setResetting(true);
    try {
      await resetPassword({ resetToken, newPassword });
      setStep("done");
    } catch (err) {
      if (err?.response?.status === 404) {
        setStep("verify");
        setResetToken(null);
        setVerified(false);
        setError("재설정 시간이 만료되었습니다. 본인 확인부터 다시 진행해 주세요.");
      } else {
        setError("일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      }
    } finally {
      setResetting(false);
    }
  }

  if (step === "done") {
    return (
      <div className="pb-28">
        <MobilePageHeader title="" onBack={() => navigate("/login")} />
        <div className="px-5 pt-16 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-blue-9 flex items-center justify-center mb-5">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="2.5">
              <polyline points="20 6 9 17 4 12" />
            </svg>
          </div>
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-1.5">비밀번호가 변경되었어요</h2>
          <p className="text-body-5 text-grey-5 leading-relaxed">
            새 비밀번호로 다시 로그인해 주세요.
            <br />
            다른 기기에서는 자동으로 로그아웃됩니다.
          </p>
        </div>
        <div className="fixed bottom-0 left-0 right-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 bg-white border-t border-grey-2">
          <button
            type="button"
            onClick={() => navigate("/login")}
            className="w-full py-3.5 rounded-xl bg-blue-9 text-white text-body-3 font-semibold hover:bg-blue-10 transition-colors"
          >
            로그인하러 가기
          </button>
        </div>
      </div>
    );
  }

  if (step === "reset") {
    return (
      <div className="pb-28">
        <MobilePageHeader title="비밀번호 재설정" onBack={() => setStep("verify")} />
        <form onSubmit={handleReset} className="px-5 pt-6 flex flex-col gap-5">
          <h2 className="text-sub-tit-4 font-bold text-grey-11">새 비밀번호를 입력해 주세요</h2>

          <div>
            <label className={labelCls}>새 비밀번호</label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="8자 이상 입력해 주세요"
                className={`${inputCls} pr-12`}
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-grey-6 hover:text-grey-8 transition-colors"
                aria-label={showPassword ? "비밀번호 숨기기" : "비밀번호 보기"}
              >
                <img src={showPassword ? eyeOffIcon : eyeIcon} alt="" className="w-5 h-5" />
              </button>
            </div>
            <div className="flex flex-wrap gap-x-3 gap-y-1 mt-2">
              {RULES.map((r) => (
                <span
                  key={r.key}
                  className={`text-body-6 font-medium flex items-center gap-1 ${
                    rules[r.key] ? "text-green-600" : "text-grey-4"
                  }`}
                >
                  <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3">
                    <polyline points="20 6 9 17 4 12" />
                  </svg>
                  {r.label}
                </span>
              ))}
            </div>
          </div>

          <div>
            <label className={labelCls}>새 비밀번호 확인</label>
            <div className="relative">
              <input
                type={showConfirm ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="새 비밀번호를 다시 입력해 주세요"
                className={`${inputCls} pr-12 ${mismatch ? "border-red-400 focus:border-red-400" : ""}`}
              />
              <button
                type="button"
                onClick={() => setShowConfirm((v) => !v)}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1 text-grey-6 hover:text-grey-8 transition-colors"
                aria-label={showConfirm ? "비밀번호 숨기기" : "비밀번호 보기"}
              >
                <img src={showConfirm ? eyeOffIcon : eyeIcon} alt="" className="w-5 h-5" />
              </button>
            </div>
            {mismatch && <p className="text-body-6 text-red-500 mt-1.5">비밀번호가 일치하지 않아요.</p>}
          </div>

          {error && <p className="text-body-5 text-red-500">{error}</p>}

          <button
            type="submit"
            disabled={!allRulesPass || !confirmPassword || mismatch || resetting}
            className="fixed bottom-0 left-0 right-0 mx-5 mb-[calc(1.25rem+env(safe-area-inset-bottom))] py-3.5 rounded-xl bg-blue-7 text-white text-btn-normal font-bold hover:bg-blue-8 disabled:bg-grey-3 transition-colors"
          >
            {resetting ? "변경 중..." : "변경하기"}
          </button>
        </form>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <MobilePageHeader title="아이디/비밀번호 찾기" onBack={() => navigate("/login")} />
      <RecoveryTabs active="password" />
      <form onSubmit={handleVerify} className="px-5 pt-6 flex flex-col gap-5">
        <h2 className="text-sub-tit-4 font-bold text-grey-11 leading-snug">
          본인 확인 후
          <br />새 비밀번호를 설정할 수 있어요
        </h2>

        <div>
          <label className={labelCls}>이메일</label>
          <input
            type="email"
            required
            value={form.email}
            onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
            placeholder="example@email.com"
            className={inputCls}
          />
        </div>

        <div>
          <label className={labelCls}>이름</label>
          <input
            value={form.name}
            onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
            placeholder="이름을 입력해 주세요"
            required
            className={inputCls}
          />
        </div>

        <PhoneVerifyField
          phone={form.phone}
          onPhoneChange={(phone) => setForm((f) => ({ ...f, phone }))}
          verified={verified}
          onVerifiedChange={setVerified}
        />

        {error && <p className="text-body-5 text-red-500">{error}</p>}

        <button
          type="submit"
          disabled={!verified || submitting}
          className="fixed bottom-0 left-0 right-0 mx-5 mb-[calc(1.25rem+env(safe-area-inset-bottom))] py-3.5 rounded-xl bg-blue-7 text-white text-btn-normal font-bold hover:bg-blue-8 disabled:bg-grey-3 transition-colors"
        >
          {submitting ? "확인 중..." : "다음"}
        </button>
      </form>
    </div>
  );
}
