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

function Section({ title, description, children }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-7">
      <h2 className="text-sub-tit-5 font-bold text-grey-10 mb-1">{title}</h2>
      {description && <p className="text-body-5 text-grey-5 mb-4">{description}</p>}
      <div className={description ? "" : "mt-5"}>{children}</div>
    </div>
  );
}

export default function Settings() {
  const { church } = useChurch();
  const pushToast = useToast();
  const [form, setForm] = useState(null);
  const [banner, setBanner] = useState({ representativeImageUrl: "", slogan: "", instagramUrl: "" });
  const [offering, setOffering] = useState({
    bankName: "",
    accountNumber: "",
    accountHolder: "",
    note: "",
  });
  const [appIconUrl, setAppIconUrl] = useState(null);
  const [faviconUrl, setFaviconUrl] = useState(null);
  const [devotionUrl, setDevotionUrl] = useState("");
  const [saving, setSaving] = useState(false);
  const [loadError, setLoadError] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([
    form,
    banner,
    offering,
    appIconUrl,
    faviconUrl,
    devotionUrl,
  ]);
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
    // 홈 배너/헌금 안내/앱 아이콘은 교회 프로필(별도 API) 소속 필드라 따로 조회한다.
    getChurchProfile(church.id)
      .then((profile) => {
        markLoaded();
        setBanner({
          representativeImageUrl: profile.representativeImageUrl ?? "",
          slogan: profile.slogan ?? "",
          instagramUrl: profile.instagramUrl ?? "",
        });
        setOffering({
          bankName: profile.offeringBankName ?? "",
          accountNumber: profile.offeringAccountNumber ?? "",
          accountHolder: profile.offeringAccountHolder ?? "",
          note: profile.offeringNote ?? "",
        });
        setAppIconUrl(profile.appIconUrl ?? "");
        setFaviconUrl(profile.faviconUrl ?? "");
        setDevotionUrl(profile.devotionUrl ?? "");
      })
      .catch((err) => {
        console.error("[Settings] 교회 프로필 조회 실패:", err);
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
        updateChurchProfile(church.id, {
          representativeImageUrl: banner.representativeImageUrl || null,
          slogan: banner.slogan || null,
          instagramUrl: banner.instagramUrl || null,
          offeringBankName: offering.bankName || null,
          offeringAccountNumber: offering.accountNumber || null,
          offeringAccountHolder: offering.accountHolder || null,
          offeringNote: offering.note || null,
          appIconUrl: appIconUrl || null,
          faviconUrl: faviconUrl || null,
          devotionUrl: devotionUrl || null,
        }),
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
          교회소개 내용(인사말·비전·섬기는 사람들 등)은{" "}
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
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-x-5 gap-y-4">
              {FIELDS.map(({ key, label }) => (
                <Field key={key} label={label} value={form[key] ?? ""} onChange={(v) => update(key, v)} />
              ))}
            </div>
          )}
        </Section>

        <Section title="홈 배너" description="홈 화면 히어로 영역의 대표 이미지와 슬로건입니다.">
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <ImageUploadField
              id="banner-image"
              label="배너 이미지"
              value={banner.representativeImageUrl}
              onChange={(url) => setBanner((p) => ({ ...p, representativeImageUrl: url }))}
              hint="* 비워두면 기본 배너 이미지가 표시됩니다"
              aspect={21 / 9}
              wide
              maxWidthClass=""
            />
            <div>
              <label className={labelCls} htmlFor="banner-slogan">
                슬로건
              </label>
              {/* 줄바꿈을 그대로 배너 큰 타이틀에 반영하므로(MainBanner.jsx) textarea로
                  받아 Enter로 직접 줄을 나눌 수 있게 한다. */}
              <textarea
                id="banner-slogan"
                className={inputCls}
                rows={2}
                value={banner.slogan}
                onChange={(e) => setBanner((p) => ({ ...p, slogan: e.target.value }))}
                placeholder="예) 함께 걸어가는&#10;믿음의 공동체"
              />
            </div>
          </div>
        </Section>

        <Section title="아이콘" description="용도별로 다른 이미지를 올릴 수 있습니다.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div>
              <label className={labelCls} htmlFor="app-icon">
                앱 아이콘(홈 화면 설치용)
              </label>
              <p className="text-body-6 text-grey-5 mb-2">
                홈 화면에 설치했을 때 보이는 아이콘입니다. 정사각형 이미지를 권장하며, 비워두면
                기본 아이콘이 표시됩니다.
              </p>
              <ImageUploadField
                id="app-icon"
                value={appIconUrl}
                onChange={setAppIconUrl}
                aspect={1}
                maxWidthClass="max-w-[15rem]"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="favicon">
                브라우저 아이콘(파비콘)
              </label>
              <p className="text-body-6 text-grey-5 mb-2">
                브라우저 탭과 구글 검색 결과에 표시되는 작은 아이콘입니다. 세부 디테일 없는
                단순한 이미지를 권장하며, 비워두면 앱 아이콘을 대신 사용합니다.
              </p>
              <ImageUploadField
                id="favicon"
                value={faviconUrl}
                onChange={setFaviconUrl}
                aspect={1}
                maxWidthClass="max-w-[15rem]"
              />
            </div>
          </div>
        </Section>

        <Section
          title="헌금 안내"
          description="주보의 헌금 안내 영역에 표시됩니다. 비워두면 해당 영역이 숨겨집니다."
        >
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-4">
            <div>
              <label className={labelCls} htmlFor="offering-bank">
                은행명
              </label>
              <input
                id="offering-bank"
                className={inputCls}
                value={offering.bankName}
                onChange={(e) => setOffering((p) => ({ ...p, bankName: e.target.value }))}
                placeholder="예) OO은행"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="offering-account">
                계좌번호
              </label>
              <input
                id="offering-account"
                className={inputCls}
                value={offering.accountNumber}
                onChange={(e) => setOffering((p) => ({ ...p, accountNumber: e.target.value }))}
                placeholder="예) 000-000000-00-000"
              />
            </div>
            <div>
              <label className={labelCls} htmlFor="offering-holder">
                예금주
              </label>
              <input
                id="offering-holder"
                className={inputCls}
                value={offering.accountHolder}
                onChange={(e) => setOffering((p) => ({ ...p, accountHolder: e.target.value }))}
                placeholder="예) OO교회"
              />
            </div>
          </div>
          <div className="mt-4">
            <label className={labelCls} htmlFor="offering-note">
              안내 문구
            </label>
            <textarea
              id="offering-note"
              className={inputCls}
              rows={3}
              value={offering.note}
              onChange={(e) => setOffering((p) => ({ ...p, note: e.target.value }))}
              placeholder="예) 헌금은 예배 전후에 안내함을 이용해 주세요."
            />
          </div>
        </Section>

        <Section title="인스타그램" description="화면 하단 푸터에 노출되는 SNS 링크입니다.">
          <div>
            <label className={labelCls} htmlFor="banner-instagram">
              인스타그램 URL
            </label>
            <input
              id="banner-instagram"
              className={inputCls}
              value={banner.instagramUrl}
              onChange={(e) => setBanner((p) => ({ ...p, instagramUrl: e.target.value }))}
              placeholder="https://www.instagram.com/..."
            />
          </div>
        </Section>

        <Section
          title="오늘의 묵상(QT)"
          description="양육·훈련 > 오늘의 묵상 화면에 띄울 주소입니다. 비워두면 기본 QT Land 사이트를 보여줍니다."
        >
          <div>
            <label className={labelCls} htmlFor="devotion-url">
              QT 사이트 URL
            </label>
            <input
              id="devotion-url"
              className={inputCls}
              value={devotionUrl}
              onChange={(e) => setDevotionUrl(e.target.value)}
              placeholder="https://www.qtland.com/quiet/quiet.php?cate=A"
            />
          </div>
        </Section>
      </div>

      {/* 액션 바 — 다른 관리자 화면(메뉴 관리, 교회 콘텐츠 관리)과 같은 패턴으로
          화면 하단에 고정한다. */}
      <div className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-sm)] px-4 md:px-8 py-3 flex items-center justify-end gap-2 flex-wrap">
        <button
          type="button"
          onClick={handleSave}
          disabled={saving || !form || appIconUrl === null || faviconUrl === null}
          className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
        >
          {saving ? "저장 중..." : "저장"}
        </button>
      </div>
    </div>
  );
}
