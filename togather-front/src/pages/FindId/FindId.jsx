import { useState } from "react";
import { Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { findLoginId } from "@/services/accountRecoveryService";
import { maskLoginId } from "@/utils/accountRecovery";
import RecoveryTabs from "@/components/accountRecovery/RecoveryTabs";
import PhoneVerifyField from "@/components/accountRecovery/PhoneVerifyField";
import MobileFindId from "./MobileFindId";

export default function FindId() {
  const { church } = useChurch();
  const [form, setForm] = useState({ name: "", phone: "" });
  const [verified, setVerified] = useState(false);
  const [status, setStatus] = useState("idle"); // idle | submitting | found
  const [found, setFound] = useState(null); // { loginId, email }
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
      setFound(await findLoginId(form));
      setStatus("found");
    } catch (err) {
      setStatus("idle");
      // AR001(404)은 "일치하는 계정 없음", 그 외는 일시적 오류로 구분해 안내한다.
      setError(
        err?.response?.status === 404
          ? "일치하는 계정을 찾을 수 없습니다. 이름과 휴대폰 번호를 확인해 주세요."
          : "일시적인 오류가 발생했습니다. 잠시 후 다시 시도해 주세요.",
      );
    }
  };

  const inputCls =
    "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";

  return (
    <>
      <div className="md:hidden">
        <MobileFindId />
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
            등록하신 정보로
            <br />
            아이디를 찾아드려요
          </p>
        </div>
      </div>

      {/* 오른쪽 폼 영역 */}
      <div className="flex-1 flex items-center justify-center bg-white px-8 py-12">
        <div className="w-full max-w-md">
          {status === "found" ? (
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
              <h2 className="text-headline-5 font-bold text-grey-11 mb-3">아이디를 찾았습니다</h2>
              <p className="text-body-3 text-grey-6 leading-relaxed mb-6">
                입력하신 정보와 일치하는 아이디입니다.
              </p>
              <p className="text-sub-tit-3 font-bold text-blue-7 bg-blue-1 rounded-xl py-4 mb-8">
                {maskLoginId(found?.loginId ?? "")}
              </p>
              <div className="flex flex-col gap-3">
                <Link
                  to="/login"
                  className="inline-block w-full py-3.5 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
                >
                  로그인으로 돌아가기
                </Link>
                <Link
                  to="/find-password"
                  className="text-body-4 text-grey-6 hover:text-blue-7 transition-colors"
                >
                  비밀번호 찾기
                </Link>
              </div>
            </div>
          ) : (
            <>
              <RecoveryTabs active="id" />
              <div className="mt-8 mb-10">
                <h2 className="text-headline-5 font-bold text-grey-11 mb-2">아이디 찾기</h2>
                <p className="text-body-3 text-grey-6">
                  가입 시 등록한 이름과 휴대폰 번호를 입력해 주세요.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div>
                  <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">이름</label>
                  <input
                    name="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleChange}
                    placeholder="홍길동"
                    className={inputCls}
                  />
                </div>

                <PhoneVerifyField
                  phone={form.phone}
                  onPhoneChange={(phone) => setForm((f) => ({ ...f, phone }))}
                  verified={verified}
                  onVerifiedChange={setVerified}
                />

                {error && (
                  <div className="bg-red-50 border border-red-200 rounded-xl px-4 py-3 text-body-4 text-red-700">
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={!verified || status === "submitting"}
                  className="w-full py-3.5 mt-1 bg-blue-7 text-white rounded-xl text-btn-normal font-bold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                >
                  {status === "submitting" ? "확인 중..." : "아이디 찾기"}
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
