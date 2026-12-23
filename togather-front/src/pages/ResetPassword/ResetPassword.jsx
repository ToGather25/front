import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { resetPassword } from "@/services/accountRecoveryService";
import MobileResetPassword from "./MobileResetPassword";

export default function ResetPassword() {
  const { church } = useChurch();
  const [searchParams] = useSearchParams();
  const resetToken = searchParams.get("token");
  const [newPassword, setNewPassword] = useState("");
  const [status, setStatus] = useState("idle"); // idle | resetting | done | invalid
  const [error, setError] = useState(null);

  const handleReset = async (e) => {
    e.preventDefault();
    setError(null);
    if (newPassword.length < 8) {
      setError("비밀번호는 8자 이상 입력해 주세요.");
      return;
    }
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
  };

  const inputCls =
    "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";

  return (
    <>
      <div className="md:hidden">
        <MobileResetPassword />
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
              새 비밀번호를 설정해 주세요
            </p>
          </div>
        </div>

        {/* 오른쪽 폼 영역 */}
        <div className="flex-1 flex items-center justify-center bg-white px-8 py-12">
          <div className="w-full max-w-md">
            {!resetToken || status === "invalid" ? (
              <div className="text-center">
                <div className="w-16 h-16 rounded-full bg-red-50 flex items-center justify-center mx-auto mb-6">
                  <svg width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
                    <line x1="18" y1="6" x2="6" y2="18" />
                    <line x1="6" y1="6" x2="18" y2="18" />
                  </svg>
                </div>
                <h2 className="text-headline-5 font-bold text-grey-11 mb-3">
                  재설정 링크가 유효하지 않습니다
                </h2>
                <p className="text-body-3 text-grey-6 leading-relaxed mb-8">
                  링크가 만료되었거나 이미 사용되었어요.
                  <br />
                  비밀번호 찾기를 다시 진행해 주세요.
                </p>
                <Link
                  to="/find-password"
                  className="inline-block w-full py-3.5 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
                >
                  비밀번호 찾기로 이동
                </Link>
              </div>
            ) : status === "done" ? (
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
                  비밀번호가 변경되었습니다.
                </h2>
                <p className="text-body-3 text-grey-6 leading-relaxed mb-8">
                  새 비밀번호로 로그인해 주세요.
                </p>
                <Link
                  to="/login"
                  className="inline-block w-full py-3.5 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
                >
                  로그인하러 가기
                </Link>
              </div>
            ) : (
              <>
                <div className="mb-10">
                  <h2 className="text-headline-5 font-bold text-grey-11 mb-2">새 비밀번호 설정</h2>
                  <p className="text-body-3 text-grey-6">새 비밀번호를 입력해 주세요.</p>
                </div>

                <form onSubmit={handleReset} className="flex flex-col gap-5">
                  <div>
                    <label
                      htmlFor="newPassword"
                      className="block text-body-4 font-semibold text-grey-9 mb-2"
                    >
                      새 비밀번호
                    </label>
                    <input
                      id="newPassword"
                      name="newPassword"
                      type="password"
                      autoComplete="new-password"
                      value={newPassword}
                      onChange={(e) => setNewPassword(e.target.value)}
                      placeholder="8자 이상 입력해 주세요"
                      className={inputCls}
                    />
                  </div>

                  {error && <p className="text-body-4 text-red-500">{error}</p>}

                  <button
                    type="submit"
                    disabled={status === "resetting" || !newPassword}
                    className="w-full py-3.5 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 disabled:bg-bluegrey-3 transition-colors"
                  >
                    {status === "resetting" ? "변경 중..." : "비밀번호 변경"}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
