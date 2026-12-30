import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { getChurchAdminInfo, updateChurchAdminInfo } from "@/services/churchInfoService";
import { getChurchProfile, updateChurchProfile } from "@/services/churchProfileService";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";
const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-3 text-grey-10 focus:outline-none focus:border-primary transition-colors";

const FIELDS = [
  { key: "name", label: "교회명" },
  { key: "shortName", label: "줄임말" },
  { key: "denomination", label: "교단" },
  { key: "pastor", label: "담임 목사" },
  { key: "address", label: "주소" },
  { key: "tel", label: "전화번호" },
  { key: "fax", label: "팩스" },
  { key: "email", label: "이메일" },
  { key: "youtubeUrl", label: "유튜브 채널 URL" },
  { key: "youtubeChannelId", label: "유튜브 채널 ID" },
];

function Field({ label, value, onChange }) {
  return (
    <div className="min-w-0">
      <label className={labelCls}>{label}</label>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={inputCls}
      />
    </div>
  );
}

function Section({ title, children }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-7">
      <h2 className="text-sub-tit-5 font-bold text-grey-10 mb-6 pb-4 border-b border-grey-2">
        {title}
      </h2>
      {children}
    </div>
  );
}

export default function Settings() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [form, setForm] = useState(null);
  const [appIconUrl, setAppIconUrl] = useState(null);
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([form, appIconUrl]);
  const leaveGuardModal = useLeaveGuard(isDirty);

  useEffect(() => {
    getChurchAdminInfo()
      .then((data) => {
        markLoaded();
        setForm(data);
      })
      .catch((err) => {
        console.error("[Settings] 조회 실패:", err);
        setLoadError(true);
      });
    // 앱 아이콘은 교회 프로필(메인페이지 관리 등과 같은 API) 소속 필드라 별도로 조회한다.
    getChurchProfile(church.id)
      .then((profile) => {
        markLoaded();
        setAppIconUrl(profile.appIconUrl ?? "");
      })
      .catch((err) => {
        console.error("[Settings] 앱 아이콘 조회 실패:", err);
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function update(key, value) {
    setForm((prev) => ({ ...prev, [key]: value }));
  }

  async function handleSave() {
    setSaving(true);
    try {
      const [updated] = await Promise.all([
        updateChurchAdminInfo(form),
        updateChurchProfile(church.id, { appIconUrl: appIconUrl || null }),
      ]);
      markLoaded();
      setForm(updated);
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[Settings] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-20">
      {leaveGuardModal}
      <div className="flex items-center justify-between mb-4 md:mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">사이트 기본 설정</h1>
      </div>

      <div className="flex flex-col gap-5">
        <p className="text-body-5 text-grey-5">
          홈 배너 이미지·인스타그램·헌금 계좌는{" "}
          <a href="/admin/main" className="text-primary underline">
            메인 페이지 관리
          </a>
          에서 수정합니다. 교회소개 내용(인사말·비전·섬기는 사람들 등)은{" "}
          <a href="/admin/church-intro" className="text-primary underline">
            교회 콘텐츠 관리
          </a>
          에서 수정합니다.
        </p>

        <Section title="교회 기본 정보">
          {!form ? (
            <p className="text-body-5 text-grey-5">
              {loadError ? "정보를 불러오지 못했습니다." : "불러오는 중..."}
            </p>
          ) : (
            <>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-5 gap-y-4">
                {FIELDS.map(({ key, label }) => (
                  <Field key={key} label={label} value={form[key] ?? ""} onChange={(v) => update(key, v)} />
                ))}
              </div>
            </>
          )}
        </Section>

        <Section title="앱 아이콘">
          <p className="text-body-5 text-grey-5 mb-4">
            홈 화면에 설치했을 때 보이는 아이콘입니다. 정사각형 이미지를 권장하며, 비워두면 기본
            아이콘이 표시됩니다.
          </p>
          <ImageUploadField
            id="app-icon"
            value={appIconUrl}
            onChange={setAppIconUrl}
            aspect={1}
            maxWidthClass="max-w-[15rem]"
          />
        </Section>
      </div>

      {/* 액션 바 — 다른 관리자 화면(메뉴 관리, 메인 페이지 관리, 교회 콘텐츠 관리)과
          같은 패턴으로 화면 하단에 고정한다. */}
      <div className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-sm)] px-4 md:px-8 py-3 flex items-center justify-end gap-2 flex-wrap">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !form || appIconUrl === null}
          className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
        >
          {saving ? "저장 중..." : "저장"}
        </button>
      </div>
    </div>
  );
}
