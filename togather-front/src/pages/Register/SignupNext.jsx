import { useState, useEffect } from "react";
import { useSearchParams, Link } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useAuth } from "@/contexts/auth";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import { registryApi } from "@/services/registryService";
import { getErrorMessage } from "@/utils/apiErrors";
import MultiSelectDropdown from "@/components/common/MultiSelectDropdown";
import KakaoAddressSearchModal from "@/components/admin/KakaoAddressSearchModal";
import DatePicker from "@/components/ui/DatePicker";

function PinSearchIcon({ className }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" strokeWidth="1.8" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
      />
      <circle cx="12" cy="10.5" r="2.5" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

export default function SignupNext() {
  const [searchParams] = useSearchParams();
  const token = searchParams.get("token");
  const { church } = useChurch();
  const { completeRegistration } = useAuth();
  const pushToast = useToast();

  const memberName = searchParams.get("name") ?? null;

  // 직분/구역/부서/봉사를 자유 입력 대신 그 교회가 실제 쓰는 소속 중에서 고르게 한다
  // (봉사만 여러 개 겸할 수 있어 복수 선택).
  const { data: affiliations } = useFetch(registryApi.registerAffiliations, [], []);
  const optionsFor = (type) => affiliations.filter((a) => a.type === type);

  const [form, setForm] = useState({
    role: "",
    region: "",
    department: "",
    services: [],
    address: "",
    addressDetail: "",
    baptismDate: "",
  });
  const [status, setStatus] = useState("idle"); // idle | submitting | done | invalid
  const [addressPicker, setAddressPicker] = useState(false);

  useEffect(() => {
    if (!token) setStatus("invalid");
  }, [token]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus("submitting");
    try {
      await completeRegistration({
        token,
        role: form.role || null,
        region: form.region || null,
        department: form.department || null,
        smallGroup: form.services.join(", ") || null,
        address: [form.address, form.addressDetail].filter(Boolean).join(" ") || null,
        baptismDate: form.baptismDate || null,
      });
      setStatus("done");
    } catch (err) {
      pushToast(getErrorMessage(err), "error");
      setStatus("idle");
    }
  };

  const inputCls =
    "w-full px-4 py-3 border border-bluegrey-3 rounded-xl text-body-3 text-grey-10 placeholder:text-grey-5 focus:border-blue-7 outline-none transition-all";

  if (status === "invalid") {
    return (
      <div className="min-h-[var(--h-viewport-minus-header)] flex items-center justify-center px-6">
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
          <h2 className="text-body-3 md:text-body-1 font-bold text-grey-11 mb-3">
            잘못된 접근입니다
          </h2>
          <p className="text-body-4 text-grey-7 leading-relaxed mb-8">
            이 페이지는 관리자의 승인 메일 속 링크를 통해서만 접근할 수
            있습니다.
          </p>
          <Link
            to="/register"
            className="inline-block w-2/3 md:w-full py-2.5 md:py-3.5 bg-blue-7 text-white rounded-xl text-body-5 md:text-body-4 md:text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
          >
            회원가입으로 돌아가기
          </Link>
        </div>
      </div>
    );
  }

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
            {church?.name ?? "교회"}의 일원이 된 것을 축하합니다!
          </h2>
          <p className="text-body-4 text-grey-7 leading-relaxed mb-8">
            이제 가입하신 이메일과 비밀번호로 로그인하실 수 있습니다.
          </p>
          <Link
            to="/login"
            className="inline-block w-2/3 md:w-full py-2.5 md:py-3.5 bg-blue-7 text-white rounded-xl text-body-5 md:text-body-4 md:text-btn-normal font-semibold hover:bg-blue-8 transition-colors"
          >
            로그인하러 가기
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-[var(--h-viewport-minus-header)] flex">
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
          <div className="flex items-center gap-2 mb-8">
            <div className="flex items-center gap-2 opacity-40">
              <span className="w-6 h-6 rounded-full bg-blue-7 text-white text-body-5 font-bold flex items-center justify-center">
                <svg
                  width="12"
                  height="12"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <polyline points="20 6 9 17 4 12" />
                </svg>
              </span>
              <span className="text-body-4 text-grey-6">정보 입력</span>
            </div>
            <div className="flex-1 h-px bg-blue-7 mx-1" />
            <div className="flex items-center gap-2">
              <span className="w-6 h-6 rounded-full bg-blue-7 text-white text-body-5 font-bold flex items-center justify-center">
                2
              </span>
              <span className="text-body-4 font-semibold text-blue-7">
                교적부 정보
              </span>
            </div>
          </div>

          <div className="mb-8">
            <h2 className="text-headline-5 font-bold text-grey-11 mb-2">
              교적부 정보를 입력해 주세요
            </h2>
            {memberName ? (
              <p className="text-body-3 text-grey-6">
                <span className="font-semibold text-blue-7">{memberName}</span>{" "}
                성도님, 환영합니다! <br/>
                아래 정보는 마이페이지에서 다시 수정할 수 있습니다.
              </p>
            ) : (
              <p className="text-body-3 text-grey-6">
                아래 정보는 마이페이지에서 다시 수정할 수 있습니다.
              </p>
            )}
          </div>

          <form onSubmit={handleSubmit} className="flex flex-col gap-5">
            <div>
              <label
                htmlFor="signup-next-role"
                className="block text-body-4 font-semibold text-grey-8 mb-1.5"
              >
                직분
              </label>
              <select
                id="signup-next-role"
                name="role"
                value={form.role}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="">선택 안 함</option>
                {optionsFor("POSITION").map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="signup-next-region"
                className="block text-body-4 font-semibold text-grey-8 mb-1.5"
              >
                구역
              </label>
              <select
                id="signup-next-region"
                name="region"
                value={form.region}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="">선택 안 함</option>
                {optionsFor("DISTRICT").map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="signup-next-department"
                className="block text-body-4 font-semibold text-grey-8 mb-1.5"
              >
                부서
              </label>
              <select
                id="signup-next-department"
                name="department"
                value={form.department}
                onChange={handleChange}
                className={inputCls}
              >
                <option value="">선택 안 함</option>
                {optionsFor("DEPARTMENT").map((a) => (
                  <option key={a.id} value={a.name}>
                    {a.name}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="signup-next-services"
                className="block text-body-4 font-semibold text-grey-8 mb-1.5"
              >
                봉사 (복수 선택)
              </label>
              <MultiSelectDropdown
                id="signup-next-services"
                options={optionsFor("SERVICE")}
                selected={form.services}
                onChange={(services) => setForm((prev) => ({ ...prev, services }))}
                className={inputCls}
              />
            </div>

            <div>
              <label
                htmlFor="signup-next-address"
                className="block text-body-4 font-semibold text-grey-8 mb-1.5"
              >
                거주지 주소
              </label>
              <div className="relative">
                <input
                  id="signup-next-address"
                  name="address"
                  type="text"
                  value={form.address}
                  onChange={handleChange}
                  placeholder="주소를 입력하세요"
                  className={`${inputCls} pr-10`}
                />
                <button
                  type="button"
                  onClick={() => setAddressPicker(true)}
                  aria-label="거주지 주소 검색"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-grey-5 hover:text-blue-7 transition-colors"
                >
                  <PinSearchIcon className="w-4 h-4" />
                </button>
              </div>
              <input
                id="signup-next-address-detail"
                name="addressDetail"
                type="text"
                value={form.addressDetail}
                onChange={handleChange}
                placeholder="상세 주소 (아파트/동/호수 등)"
                className={`${inputCls} mt-2`}
                aria-label="상세 주소"
              />
            </div>

            <div>
              <label
                htmlFor="signup-next-baptismDate"
                className="block text-body-4 font-semibold text-grey-8 mb-1.5"
              >
                세례일
              </label>
              <DatePicker
                id="signup-next-baptismDate"
                name="baptismDate"
                value={form.baptismDate}
                onChange={handleChange}
                className={inputCls}
              />
            </div>

            <button
              type="submit"
              disabled={status === "submitting"}
              className="w-full py-3.5 mt-1 bg-blue-7 text-white rounded-xl text-btn-normal font-semibold hover:bg-blue-8 disabled:bg-blue-3 transition-colors"
            >
              {status === "submitting" ? "처리 중..." : "입력 완료"}
            </button>
          </form>
        </div>
      </div>
      {addressPicker && (
        <KakaoAddressSearchModal
          title="거주지 주소 검색"
          onCancel={() => setAddressPicker(false)}
          onConfirm={({ label }) => {
            setForm((prev) => ({ ...prev, address: label }));
            setAddressPicker(false);
          }}
        />
      )}
    </div>
  );
}
