import { useState } from "react";
import { Link, useLocation } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useAuth } from "@/contexts/auth";
import { getErrorMessage } from "@/utils/apiErrors";
import { useToast } from "@/contexts/ToastContext";
import { OAUTH_PROVIDER_NAMES } from "@/services/oauthProviders";
import IcoPhone from "@/assets/web-icon/main-phone.svg";
import MobileRegister from "@/pages/Register/MobileRegister";
import {
  YEAR_OPTIONS,
  MONTH_OPTIONS,
  daysInMonth,
} from "@/pages/Register/registerFields";

const EMAIL_RULE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PW_RULE =
  /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*~])[A-Za-z\d!@#$%^&*~]{8,}$/;

export default function Register() {
  const { church } = useChurch();
  // 가입 문의 연락처는 교회 대표번호를 쓴다 — 교회별로 달라 하드코딩하면 안 된다.
  const adminContact = church.tel;
  const { register, oauthRegister } = useAuth();
  // 소셜 로그인 중 REGISTRATION_REQUIRED를 받으면 OAuthCallback.jsx가 이 state를 싣고
  // 이 페이지로 보낸다 — provider가 준 값(이름/이메일, 구글은 People API 동의 시 전화번호·
  // 생년월일까지)만 미리 채우고, 나머지는 일반 가입과 동일하게 직접 입력받는다(oauth-design.md).
  // 전부 수정 가능한 일반 입력칸이라, 틀리게 prefill돼도 사용자가 바로 고칠 수 있다.
  const oauth = useLocation().state?.oauth ?? null;
  const [oauthBirthYear = "", oauthBirthMonth = "", oauthBirthDay = ""] = (
    oauth?.birthdate?.split("-") ?? []
  ).map(Number);
  const [form, setForm] = useState({
    name: oauth?.name ?? "",
    birthYear: oauthBirthYear,
    birthMonth: oauthBirthMonth,
    birthDay: oauthBirthDay,
    phone: oauth?.phone ?? "",
    email: oauth?.email ?? "",
    password: "",
    confirm: "",
    agreePrivacy: false,
  });
  const [errors, setErrors] = useState({});
  const [status, setStatus] = useState("idle");
  const [showDuplicateModal, setShowDuplicateModal] = useState(false);
  const [submitError, setSubmitError] = useState("");
  const pushToast = useToast();

  async function handleCopyContact() {
    try {
      await navigator.clipboard.writeText(adminContact);
      pushToast("연락처가 복사되었습니다");
    } catch {
      // 클립보드 API 미지원 환경 — 조용히 무시(연락처는 여전히 화면에 보임)
    }
  }

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    const nextValue = type === "checkbox" ? checked : value;
    setForm((prev) => {
      const next = { ...prev, [name]: nextValue };

      if (name === "email") {
        setErrors((prevErrors) => ({
          ...prevErrors,
          email:
            value && !EMAIL_RULE.test(value)
              ? "이메일 형식으로 입력해 주세요."
              : "",
        }));
      }
      if (name === "password") {
        setErrors((prevErrors) => ({
          ...prevErrors,
          password:
            value && !PW_RULE.test(value)
              ? "영문·숫자·특수문자 조합 8자 이상이어야 합니다."
              : "",
          confirm:
            next.confirm && next.confirm !== value
              ? "비밀번호가 일치하지 않습니다."
              : "",
        }));
      }
      if (name === "confirm") {
        setErrors((prevErrors) => ({
          ...prevErrors,
          confirm:
            value && value !== next.password
              ? "비밀번호가 일치하지 않습니다."
              : "",
        }));
      }

      return next;
    });
  };

  const handleBirthSelectChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => {
      const next = { ...prev, [name]: value };
      const maxDay = daysInMonth(next.birthYear, next.birthMonth);
      if (next.birthDay && Number(next.birthDay) > maxDay) next.birthDay = "";
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("submitting");
    setSubmitError("");
    try {
      const birthdate = `${form.birthYear}-${String(form.birthMonth).padStart(2, "0")}-${String(form.birthDay).padStart(2, "0")}`;
      const payload = {
        name: form.name,
        birthdate,
        phone: form.phone,
        email: form.email,
        agreePrivacy: form.agreePrivacy,
      };
      if (!oauth) {
        payload.password = form.password;
      }
      if (oauth) {
        await oauthRegister(oauth.provider, {
          ...payload,
          registrationTicket: oauth.registrationTicket,
        });
      } else {
        await register(payload);
      }
      setStatus("done");
    } catch (err) {
      setStatus("idle");
      if (err.response?.data?.code === "SU001") {
        setShowDuplicateModal(true);
      } else {
        setSubmitError(getErrorMessage(err));
      }
    }
  };

  const canSubmit =
    form.agreePrivacy &&
    EMAIL_RULE.test(form.email) &&
    (oauth ||
      (PW_RULE.test(form.password) && form.password === form.confirm)) &&
    status !== "submitting";

  const inputCls =
    "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";
  const birthSelectCls =
    "px-3 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 bg-white focus:border-blue-7 outline-none transition-all";

  if (status === "done") {
    return (
      <div className="min-h-[var(--h-viewport-minus-header)] flex items-center justify-center px-6">
        <div className="w-full max-w-sm text-center">
          <div className="w-14 h-14 rounded-full bg-blue-1 flex items-center justify-center mx-auto mb-5">
            <svg
              width="24"
              height="24"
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
          <h2 className="text-body-3 md:text-body-1 font-bold text-grey-11 mb-3">
            가입 신청이 완료되었습니다
          </h2>
          <p className="text-body-4 text-grey-7 leading-relaxed mb-8">
            성도 확인을 위해 관리자 승인 대기 중입니다.
            <br />
            승인이 완료되면 입력하신 이메일로 안내 메일이 발송됩니다.
            <br />
            {oauth
              ? `메일의 링크에서 정보 입력을 마치시면 ${OAUTH_PROVIDER_NAMES[oauth.provider]} 로그인 버튼으로 로그인하실 수 있어요.`
              : "메일의 링크에서 정보 입력을 마치시면 로그인하실 수 있어요."}
          </p>
          <Link
            to="/login"
            className="inline-block w-2/3 md:w-full py-2.5 md:py-3.5 bg-blue-7 text-white rounded-xl text-body-5 md:text-body-4 md:text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
          >
            로그인으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="md:hidden">
        {showDuplicateModal ? (
          <div
            data-testid="mobile-duplicate-screen"
            className="min-h-[var(--h-viewport-minus-header)] flex flex-col items-center justify-center px-6 text-center"
          >
            <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-5">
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
            <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-3">
              신청을 확인해 주세요
            </h3>
            <p className="text-body-3 text-grey-7 leading-relaxed mb-6">
              이미 등록된 정보거나
              <br />
              승인 대기 중인 휴대폰 번호입니다.
              <br />
              교회 사무실로 문의해주세요.
            </p>
            <button
              type="button"
              onClick={handleCopyContact}
              className="flex items-center justify-center gap-1.5 text-body-4 text-grey-7 mb-8 hover:text-blue-7 transition-colors"
            >
              <img src={IcoPhone} className="w-4 h-4 opacity-80" alt="" />
              {adminContact}
            </button>
            <button
              onClick={() => setShowDuplicateModal(false)}
              className="w-full py-3.5 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
            >
              확인
            </button>
          </div>
        ) : (
          <MobileRegister
            form={form}
            errors={errors}
            status={status}
            submitError={submitError}
            onChange={handleChange}
            onSubmit={handleSubmit}
            oauthProviderName={
              oauth ? OAUTH_PROVIDER_NAMES[oauth.provider] : null
            }
          />
        )}
      </div>

      {showDuplicateModal ? (
        <div
          data-testid="desktop-duplicate-screen"
          className="hidden md:flex min-h-[var(--h-viewport-minus-header)] items-center justify-center px-6"
        >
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
            <h3 className="text-body-3 md:text-body-1 font-bold text-grey-11 mb-3">
              신청을 확인해 주세요
            </h3>
            <p className="text-body-4 text-grey-7 leading-relaxed mb-8">
              이미 등록된 정보거나
              <br />
              승인 대기 중인 휴대폰 번호입니다.
              <br />
              교회 사무실로 문의해주세요.
            </p>
            <button
              type="button"
              onClick={handleCopyContact}
              className="flex items-center justify-center gap-1.5 text-body-4 text-grey-7 mb-6 mx-auto hover:text-blue-7 transition-colors"
            >
              <img src={IcoPhone} className="w-4 h-4 opacity-80" alt="" />
              {adminContact}
            </button>
            <button
              onClick={() => setShowDuplicateModal(false)}
              className="w-2/3 md:w-full mx-auto block py-2.5 md:py-3.5 bg-blue-7 text-white rounded-xl text-body-5 md:text-body-4 md:text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
            >
              확인
            </button>
          </div>
        </div>
      ) : (
        <div
          data-testid="desktop-register"
          className="hidden md:flex min-h-[var(--h-viewport-minus-header)]"
        >
          {/* 왼쪽 브랜드 패널 */}
          <div className="hidden lg:flex lg:w-[45%] bg-blue-9 flex-col justify-between p-14 relative overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-10 via-blue-9 to-blue-7 opacity-90" />

            <div className="relative">
              <h1 className="text-headline-4 font-bold text-white mb-3">
                {church?.name ?? "ToGather"}
              </h1>
              <p className="text-body-2 text-white/70 leading-relaxed">
                교회 성도님들을 위한
                <br />
                커뮤니티 서비스 회원가입
              </p>
            </div>

            <div className="relative">
              <div className="border-t border-white/20 pt-8">
                <p className="text-body-4 text-white/50 mb-5">가입 절차</p>
                <ol className="flex flex-col gap-4">
                  {[
                    { step: "01", text: "정보 입력 및 가입 신청" },
                    { step: "02", text: "관리자 승인 후 이메일로 안내 발송" },
                    { step: "03", text: "메일의 링크에서 정보 입력 완료" },
                  ].map(({ step, text }) => (
                    <li key={step} className="flex items-center gap-3">
                      <span className="text-body-5 font-bold text-blue-4 w-8 shrink-0">
                        {step}
                      </span>
                      <span className="text-body-4 text-white/80">{text}</span>
                    </li>
                  ))}
                </ol>
              </div>
            </div>
          </div>

          {/* 오른쪽 폼 영역 */}
          <div className="flex-1 flex items-center justify-center bg-white px-8 py-12 overflow-y-auto">
            <div className="w-full max-w-md">
              {/* 단계 표시 */}
              <div className="hidden md:flex items-center gap-2 mb-8">
                <div className="flex items-center gap-2">
                  <span className="w-6 h-6 rounded-full bg-blue-7 text-white text-body-5 font-bold flex items-center justify-center">
                    1
                  </span>
                  <span className="text-body-4 font-semibold text-blue-7">
                    정보 입력
                  </span>
                </div>
                <div className="flex-1 h-px bg-bluegrey-2 mx-1" />
                <div className="flex items-center gap-2 opacity-40">
                  <span className="w-6 h-6 rounded-full bg-bluegrey-3 text-white text-body-5 font-bold flex items-center justify-center">
                    2
                  </span>
                  <span className="text-body-4 text-grey-6">
                    정보 입력 완료
                  </span>
                </div>
              </div>

              <div className="hidden md:block mb-8">
                <h2 className="text-headline-5 font-bold text-grey-11 mb-2">
                  회원가입
                </h2>
                <p className="text-body-3 text-grey-6">
                  {oauth
                    ? `${OAUTH_PROVIDER_NAMES[oauth.provider]} 계정으로 가입을 진행합니다. 나머지 정보만 입력해 주세요.`
                    : `${church?.name ?? "교회"} 성도이신가요? 먼저 정보를 입력해 주세요.`}
                </p>
              </div>

              <form onSubmit={handleSubmit} className="flex flex-col gap-5">
                <div>
                  <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
                    이름 <span className="text-red-400">*</span>
                  </label>
                  <input
                    name="name"
                    type="text"
                    required
                    value={form.name}
                    onChange={handleChange}
                    placeholder="이름을 입력하세요"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
                    생년월일 <span className="text-red-400">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <select
                      name="birthYear"
                      required
                      value={form.birthYear}
                      onChange={handleBirthSelectChange}
                      className={`${birthSelectCls} flex-1`}
                    >
                      <option value="" disabled>
                        년도
                      </option>
                      {YEAR_OPTIONS.map((y) => (
                        <option key={y} value={y}>
                          {y}년
                        </option>
                      ))}
                    </select>
                    <select
                      name="birthMonth"
                      required
                      value={form.birthMonth}
                      onChange={handleBirthSelectChange}
                      className={`${birthSelectCls} flex-1`}
                    >
                      <option value="" disabled>
                        월
                      </option>
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m} value={m}>
                          {m}월
                        </option>
                      ))}
                    </select>
                    <select
                      name="birthDay"
                      required
                      value={form.birthDay}
                      onChange={handleChange}
                      className={`${birthSelectCls} flex-1`}
                    >
                      <option value="" disabled>
                        일
                      </option>
                      {Array.from(
                        {
                          length: daysInMonth(form.birthYear, form.birthMonth),
                        },
                        (_, i) => i + 1,
                      ).map((d) => (
                        <option key={d} value={d}>
                          {d}일
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
                    휴대폰 번호 <span className="text-red-400">*</span>
                  </label>
                  <input
                    name="phone"
                    type="tel"
                    required
                    value={form.phone}
                    onChange={handleChange}
                    placeholder="010-0000-0000"
                    className={inputCls}
                  />
                </div>

                <div>
                  <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
                    이메일 <span className="text-red-400">*</span>
                  </label>
                  <input
                    name="email"
                    type="email"
                    required
                    value={form.email}
                    onChange={handleChange}
                    placeholder="example@email.com"
                    className={inputCls}
                  />
                  <p className="mt-1 h-[var(--size-18)] text-body-5 text-red-500">
                    {errors.email}
                  </p>
                </div>

                {!oauth && (
                  <>
                    <div>
                      <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
                        비밀번호 <span className="text-red-400">*</span>
                      </label>
                      <input
                        name="password"
                        type="password"
                        required
                        value={form.password}
                        onChange={handleChange}
                        placeholder="영문·숫자·특수문자 조합 8자 이상"
                        className={inputCls}
                      />
                      <p className="mt-1 h-[var(--size-18)] text-body-5 text-red-500">
                        {errors.password}
                      </p>
                    </div>

                    <div>
                      <label className="block text-body-4 font-semibold text-grey-8 mb-1.5">
                        비밀번호 확인 <span className="text-red-400">*</span>
                      </label>
                      <input
                        name="confirm"
                        type="password"
                        required
                        value={form.confirm}
                        onChange={handleChange}
                        placeholder="비밀번호를 한 번 더 입력하세요"
                        className={inputCls}
                      />
                      <p className="mt-1 h-[var(--size-18)] text-body-5 text-red-500">
                        {errors.confirm}
                      </p>
                    </div>
                  </>
                )}

                <div className="flex items-start gap-3 py-1">
                  <input
                    id="agreePrivacy"
                    name="agreePrivacy"
                    type="checkbox"
                    required
                    checked={form.agreePrivacy}
                    onChange={handleChange}
                    className="w-4 h-4 mt-0.5 accent-blue-7 shrink-0"
                  />
                  <label
                    htmlFor="agreePrivacy"
                    className="text-body-4 text-grey-7 cursor-pointer select-none leading-relaxed"
                  >
                    <span className="text-red-400">*</span> 개인정보 수집·이용에
                    동의합니다. 수집된 정보는 교회 구성원 관리 목적으로만
                    사용됩니다.{" "}
                    <Link to="/privacy" className="text-blue-6 hover:underline">
                      개인정보처리방침
                    </Link>
                  </label>
                </div>

                <button
                  type="submit"
                  disabled={!canSubmit}
                  className="w-full py-3.5 mt-1 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
                >
                  {status === "submitting" ? "신청 중..." : "가입 신청하기"}
                </button>
                {submitError && (
                  <p className="text-body-4 text-red-500 bg-red-50 rounded-xl px-4 py-3 whitespace-pre-line">
                    {submitError}
                  </p>
                )}
              </form>

              <p className="text-center text-body-4 text-grey-6 mt-8 border-t border-grey-2 pt-6">
                이미 계정이 있으신가요?{" "}
                <Link
                  to="/login"
                  className="text-blue-12 hover:underline font-semibold"
                >
                  로그인
                </Link>
              </p>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
