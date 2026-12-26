import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { findEmail } from "@/services/accountRecoveryService";
import { maskEmail } from "@/utils/accountRecovery";
import { OAUTH_PROVIDER_NAMES } from "@/services/oauthProviders";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import RecoveryTabs from "@/components/accountRecovery/RecoveryTabs";
import DatePicker from "@/components/ui/DatePicker";

const inputCls =
  "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-4 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";
const labelCls = "block text-body-4 font-semibold text-grey-8 mb-1.5";

export default function MobileFindId() {
  const { church } = useChurch();
  const navigate = useNavigate();
  const [form, setForm] = useState({ name: "", birthdate: "", phone: "" });
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState(null); // null | "found" | "notFound"
  const [found, setFound] = useState(null);

  function handleChange(e) {
    const { name, value } = e.target;
    setForm((f) => ({ ...f, [name]: value }));
  }

  async function handleSubmit(e) {
    e.preventDefault();
    setSubmitting(true);
    try {
      setFound(await findEmail(form));
      setResult("found");
    } catch {
      setResult("notFound");
    } finally {
      setSubmitting(false);
    }
  }

  function reset() {
    setResult(null);
    setFound(null);
  }

  if (result === "found") {
    return (
      <div className="pb-28">
        <MobilePageHeader title="이메일 찾기" onBack={reset} />
        <div className="px-5 pt-10 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-blue-1 flex items-center justify-center mb-4">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#3B5280" strokeWidth="2">
              <path d="M17 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
          </div>
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-1.5">회원님의 이메일을 찾았어요</h2>
          <p className="text-body-5 text-grey-5 mb-6">개인정보 보호를 위해 일부만 보여드려요.</p>
          <div className="w-full bg-grey-1 rounded-xl py-5">
            <p className="text-sub-tit-5 font-bold text-grey-10">{maskEmail(found?.email)}</p>
            {found?.provider && (
              <p className="text-body-5 text-grey-5 mt-1">
                {OAUTH_PROVIDER_NAMES[found.provider]} 계정으로 가입
              </p>
            )}
          </div>
        </div>
        <div className="fixed bottom-0 left-0 right-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 bg-white border-t border-grey-2 flex flex-col gap-2">
          {!found?.provider && (
            <Link
              to="/find-password"
              className="w-full text-center py-3.5 rounded-xl border border-grey-3 text-body-3 font-semibold text-grey-8 hover:bg-grey-1 transition-colors"
            >
              비밀번호 찾기
            </Link>
          )}
          <Link
            to="/login"
            className="w-full text-center py-3.5 rounded-xl bg-blue-9 text-white text-body-3 font-semibold hover:bg-blue-10 transition-colors"
          >
            로그인하기
          </Link>
        </div>
      </div>
    );
  }

  if (result === "notFound") {
    return (
      <div className="pb-28">
        <MobilePageHeader title="이메일 찾기" onBack={reset} />
        <div className="px-5 pt-10 flex flex-col items-center text-center">
          <div className="w-14 h-14 rounded-full bg-red-50 flex items-center justify-center mb-4">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#ef4444" strokeWidth="2.5">
              <line x1="18" y1="6" x2="6" y2="18" />
              <line x1="6" y1="6" x2="18" y2="18" />
            </svg>
          </div>
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-1.5">일치하는 회원 정보가 없어요</h2>
          <p className="text-body-5 text-grey-5 mb-6 leading-relaxed">
            입력한 이름·생년월일·휴대폰 번호를 다시 확인해 주세요.
            <br />
            가입 신청 후 승인 대기 중이라면 아직 계정이 없어요.
          </p>
          <div className="w-full bg-grey-1 rounded-xl p-4 flex items-center justify-between">
            <div className="text-left">
              <p className="text-body-4 font-semibold text-grey-9">교회 사무실 문의</p>
              <p className="text-body-5 text-grey-5 mt-0.5">{church.tel} · 평일 9시~6시</p>
            </div>
            {church.tel && (
              <a
                href={`tel:${church.tel.replace(/[^0-9]/g, "")}`}
                aria-label="교회 사무실에 전화 걸기"
                className="w-9 h-9 shrink-0 rounded-full bg-white border border-grey-3 flex items-center justify-center text-blue-7"
              >
                <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                  <path d="M22 16.92v3a2 2 0 01-2.18 2 19.79 19.79 0 01-8.63-3.07 19.5 19.5 0 01-6-6 19.79 19.79 0 01-3.07-8.67A2 2 0 014.11 2h3a2 2 0 012 1.72c.127.96.361 1.903.7 2.81a2 2 0 01-.45 2.11L8.09 9.91a16 16 0 006 6l1.27-1.27a2 2 0 012.11-.45c.907.339 1.85.573 2.81.7A2 2 0 0122 16.92z" />
                </svg>
              </a>
            )}
          </div>
        </div>
        <div className="fixed bottom-0 left-0 right-0 px-5 pb-[calc(1.25rem+env(safe-area-inset-bottom))] pt-3 bg-white flex flex-col gap-2">
          <Link
            to="/register"
            className="w-full text-center py-3.5 rounded-xl border border-grey-3 text-body-3 font-semibold text-grey-8 hover:bg-grey-1 transition-colors"
          >
            회원가입
          </Link>
          <button
            type="button"
            onClick={reset}
            className="w-full py-3.5 rounded-xl bg-blue-9 text-white text-body-3 font-semibold hover:bg-blue-10 transition-colors"
          >
            다시 입력하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pb-28">
      <MobilePageHeader title="이메일/비밀번호 찾기" onBack={() => navigate("/login")} />
      <RecoveryTabs active="id" />
      <form onSubmit={handleSubmit} className="px-5 pt-6 flex flex-col gap-5">
        <h2 className="text-sub-tit-4 font-bold text-grey-11 leading-snug">
          가입할 때 등록한
          <br />
          이름·생년월일·휴대폰 번호를 입력해 주세요
        </h2>

        <div>
          <label htmlFor="find-id-m-name" className={labelCls}>이름</label>
          <input
            id="find-id-m-name"
            name="name"
            value={form.name}
            onChange={handleChange}
            placeholder="이름을 입력해 주세요"
            required
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="find-id-m-birthdate" className={labelCls}>생년월일</label>
          <DatePicker
            id="find-id-m-birthdate"
            name="birthdate"
            value={form.birthdate}
            onChange={handleChange}
            required
            className={inputCls}
          />
        </div>

        <div>
          <label htmlFor="find-id-m-phone" className={labelCls}>휴대폰 번호</label>
          <input
            id="find-id-m-phone"
            name="phone"
            type="tel"
            value={form.phone}
            onChange={handleChange}
            placeholder="010-0000-0000"
            required
            className={inputCls}
          />
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="fixed bottom-0 left-0 right-0 mx-5 mb-[calc(1.25rem+env(safe-area-inset-bottom))] py-3.5 rounded-xl bg-blue-7 text-white text-btn-normal font-bold hover:bg-blue-8 disabled:bg-grey-3 transition-colors"
        >
          {submitting ? "확인 중..." : "이메일 찾기"}
        </button>
      </form>
    </div>
  );
}
