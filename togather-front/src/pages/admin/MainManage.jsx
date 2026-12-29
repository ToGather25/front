import { useState, useEffect } from "react";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getChurchProfile, updateChurchProfile } from "@/services/churchProfileService";
import ImageUploadField from "@/components/admin/ImageUploadField";
import { useToast } from "@/contexts/ToastContext";
import { useFormDirty } from "@/hooks/useFormDirty";
import { useLeaveGuard } from "@/hooks/useLeaveGuard";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-4 py-3 text-body-5 md:text-body-3 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

function Card({ title, children, description }) {
  return (
    <div className="bg-white rounded-2xl border border-grey-2 p-6">
      <h2 className="text-sub-tit-5 font-bold text-grey-10 mb-1">{title}</h2>
      {description && <p className="text-body-5 text-grey-5 mb-4">{description}</p>}
      <div className={description ? "" : "mt-5"}>{children}</div>
    </div>
  );
}

export default function MainManage() {
  const { church } = useChurch();
  const pushToast = useToast();

  const { data: initialProfile } = useFetch(() => getChurchProfile(church.id), [church.id], null);

  const [banner, setBanner] = useState({ representativeImageUrl: "", slogan: "", instagramUrl: "" });
  const [appIconUrl, setAppIconUrl] = useState("");
  const [offering, setOffering] = useState({
    bankName: "",
    accountNumber: "",
    accountHolder: "",
    note: "",
  });
  const [saving, setSaving] = useState(false);
  const { isDirty, markLoaded, markSaved } = useFormDirty([banner, appIconUrl, offering]);
  const leaveGuardModal = useLeaveGuard(isDirty);

  useEffect(() => {
    if (initialProfile) {
      markLoaded();
      setBanner({
        representativeImageUrl: initialProfile.representativeImageUrl ?? "",
        slogan: initialProfile.slogan ?? "",
        instagramUrl: initialProfile.instagramUrl ?? "",
      });
      setAppIconUrl(initialProfile.appIconUrl ?? "");
      setOffering({
        bankName: initialProfile.offeringBankName ?? "",
        accountNumber: initialProfile.offeringAccountNumber ?? "",
        accountHolder: initialProfile.offeringAccountHolder ?? "",
        note: initialProfile.offeringNote ?? "",
      });
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialProfile]);

  async function handleSave() {
    setSaving(true);
    try {
      // 프로필을 통째 교체 — 교회 프로필 편집 화면이 이 한 곳뿐이므로 모든 필드를 여기서 싣는다.
      await updateChurchProfile(church.id, {
        representativeImageUrl: banner.representativeImageUrl || null,
        slogan: banner.slogan || null,
        instagramUrl: banner.instagramUrl || null,
        offeringBankName: offering.bankName || null,
        offeringAccountNumber: offering.accountNumber || null,
        offeringAccountHolder: offering.accountHolder || null,
        offeringNote: offering.note || null,
        appIconUrl: appIconUrl || null,
      });
      markSaved();
      pushToast("저장되었습니다");
    } catch (err) {
      console.error("[MainManage] 저장 실패:", err);
      pushToast("저장에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="pb-20">
      {leaveGuardModal}
      <div className="mb-6">
        <h1 className="text-sub-tit-4 md:text-headline-5 font-bold text-grey-11">
          메인 페이지 관리
        </h1>
      </div>

      <div className="grid gap-5">
        <Card title="홈 배너" description="홈 화면 히어로 영역의 대표 이미지와 슬로건입니다.">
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
        </Card>

        <Card
          title="앱 아이콘"
          description="홈 화면에 설치했을 때 보이는 아이콘입니다. 정사각형 이미지를 권장하며, 비워두면 기본 아이콘이 표시됩니다."
        >
          <ImageUploadField
            id="app-icon"
            value={appIconUrl}
            onChange={setAppIconUrl}
            aspect={1}
            maxWidthClass="max-w-[15rem]"
          />
        </Card>

        <Card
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
        </Card>

        <Card title="푸터" description="화면 하단 푸터에 노출되는 SNS 링크입니다.">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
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
            <div>
              <label className={labelCls}>유튜브 채널</label>
              <p className="text-body-5 md:text-body-3 text-grey-10 pb-2 break-words">
                {church.social?.youtube || "-"}
              </p>
              <p className="text-body-5 text-grey-5">* 수정은 사이트 기본 설정에서 합니다.</p>
            </div>
          </div>
        </Card>
      </div>

      {/* 액션 바 — 콘텐츠에 섞이지 않도록 화면 하단에 폭 전체를 차지하는 띠로 고정
          (교회소개 관리의 SectionEditorLayout과 동일한 패턴) */}
      <div className="fixed bottom-0 left-0 md:left-[var(--size-220)] right-0 z-40 bg-white border-t border-grey-2 shadow-[var(--shadow-sticky-top-sm)] px-4 md:px-8 py-3 flex items-center justify-end gap-2 flex-wrap">
        <button
          onClick={handleSave}
          disabled={saving}
          className="shrink-0 whitespace-nowrap px-3 md:px-5 py-2 md:py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold disabled:opacity-50 transition-colors"
        >
          {saving ? "저장 중..." : "저장"}
        </button>
      </div>
    </div>
  );
}
