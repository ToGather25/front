import { useEffect, useRef, useState } from "react";
import { formatCountdown } from "@/utils/accountRecovery";

const CODE_LENGTH = 6;
const COUNTDOWN_SECONDS = 180;

const fieldCls =
  "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-4 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all disabled:bg-grey-1 disabled:text-grey-5";

/**
 * 휴대폰 인증번호 입력 — 디자인에는 SMS 재전송/인증 단계가 있지만, 백엔드에 SMS 발송·검증
 * API가 아직 없다(accountRecoveryService.js 참고). 그래서 이 컴포넌트는 프론트에서만 동작하는
 * 임시 구현이다: "재전송"을 누르면 타이머만 시작하고(실제 문자는 가지 않는다), 6자리를 채우면
 * 로컬에서 바로 "인증완료" 처리한다. 실제 본인확인은 이 뒤 제출 버튼이 호출하는
 * findLoginId/verifyPasswordReset(이름·이메일+휴대폰 조회)이 담당한다.
 * SMS 인프라가 생기면 이 컴포넌트의 재전송/검증 로직만 실제 API 호출로 바꾸면 된다.
 */
export default function PhoneVerifyField({ phone, onPhoneChange, verified, onVerifiedChange, label = "휴대폰 번호" }) {
  const [sent, setSent] = useState(false);
  const [code, setCode] = useState("");
  const [secondsLeft, setSecondsLeft] = useState(COUNTDOWN_SECONDS);
  const intervalRef = useRef(null);

  useEffect(() => {
    return () => clearInterval(intervalRef.current);
  }, []);

  function startCountdown() {
    clearInterval(intervalRef.current);
    setSecondsLeft(COUNTDOWN_SECONDS);
    intervalRef.current = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          clearInterval(intervalRef.current);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
  }

  function handleSend() {
    if (!phone) return;
    setSent(true);
    setCode("");
    onVerifiedChange(false);
    startCountdown();
  }

  function handleCodeChange(e) {
    const value = e.target.value.replace(/\D/g, "").slice(0, CODE_LENGTH);
    setCode(value);
    if (value.length === CODE_LENGTH) onVerifiedChange(true);
  }

  return (
    <div>
      <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">{label}</label>
      <div className="flex gap-2">
        <input
          type="tel"
          required
          value={phone}
          onChange={(e) => onPhoneChange(e.target.value)}
          placeholder="010-0000-0000"
          disabled={verified}
          className={`flex-1 ${fieldCls}`}
        />
        <button
          type="button"
          onClick={handleSend}
          disabled={!phone || verified}
          className="shrink-0 px-4 rounded-xl border border-blue-7 text-blue-7 text-body-4 font-semibold hover:bg-blue-1 disabled:border-grey-3 disabled:text-grey-4 disabled:hover:bg-transparent transition-colors"
        >
          {sent ? "재전송" : "전송"}
        </button>
      </div>

      {sent && (
        <div className="mt-2">
          <div className="relative">
            <input
              type="text"
              inputMode="numeric"
              value={code}
              onChange={handleCodeChange}
              placeholder="인증번호 6자리"
              disabled={verified}
              className={`pr-24 ${fieldCls}`}
            />
            {verified ? (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-body-5 font-semibold text-green-600">
                ✓ 인증완료
              </span>
            ) : (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-body-5 font-semibold text-red-500">
                {formatCountdown(secondsLeft)}
              </span>
            )}
          </div>
          {!verified && (
            <p className="text-body-6 text-grey-5 mt-1.5">
              문자가 오지 않나요? 스팸함을 확인하거나 재전송해 주세요.
            </p>
          )}
        </div>
      )}
    </div>
  );
}
