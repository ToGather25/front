import { useState } from "react";
import { useNavigate, useSearchParams } from "react-router";
import { resetPassword } from "@/services/accountRecoveryService";
import { checkPasswordRules } from "@/utils/accountRecovery";
import MobilePageHeader from "@/components/common/MobilePageHeader";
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

export default function MobileResetPassword() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token");

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirm, setShowConfirm] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | resetting | done | invalid
  const [error, setError] = useState(null);

  const rules = checkPasswordRules(newPassword);
  const allRulesPass = Object.values(rules).every(Boolean);
  const mismatch = confirmPassword.length > 0 && newPassword !== confirmPassword;

  async function handleReset(e) {
    e.preventDefault();
    setError(null);
    setStatus("resetting");
    try {
      await resetPassword({ resetToken, newPassword });
      setStatus("done");
    } catch (err) {
      if (err?.response?.status === 404) {
        setStatus("invalid");
      } else {
        setStatus("idle");
        setError("일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.");
      }
    }
  }

  if (!resetToken || status === "invalid") {
    return (
      <div className="pb-28">
        <MobilePageHeader title="" onBack={() => navigate("/find-password")} />
        <div className="px-5 pt-16 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-5">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </div>
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-1.5">
            재설정 링크가 유효하지 않아요
          </h2>
          <p className="text-body-5 text-grey-5 leading-relaxed">
            링크가 만료되었거나 이미 사용되었어요.
            <br />
            비밀번호 찾기를 다시 진행해 주세요.
          </p>
        </div>
        <div className="fixed bottom-0 left-0 right-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 bg-white border-t border-grey-2">
          <button
            type="button"
            onClick={() => navigate("/find-password")}
            className="w-full py-3.5 rounded-xl bg-blue-9 text-white text-body-3 font-semibold hover:bg-blue-10 transition-colors"
          >
            비밀번호 찾기로 이동
          </button>
        </div>
      </div>
    );
  }

  if (status === "done") {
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

  return (
    <div className="pb-28">
      <MobilePageHeader title="비밀번호 재설정" onBack={() => navigate("/login")} />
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
          disabled={!allRulesPass || !confirmPassword || mismatch || status === "resetting"}
          className="fixed bottom-0 left-0 right-0 mx-5 mb-[calc(1.25rem+env(safe-area-inset-bottom))] py-3.5 rounded-xl bg-blue-7 text-white text-btn-normal font-bold hover:bg-blue-8 disabled:bg-grey-3 transition-colors"
        >
          {status === "resetting" ? "변경 중..." : "변경하기"}
        </button>
      </form>
    </div>
  );
}
