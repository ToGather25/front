import { useState, useRef } from "react";
import { useAuth } from "@/contexts/auth";
import { useChurch } from "@/contexts/ChurchContext";
import { useToast } from "@/contexts/ToastContext";
import { useFetch } from "@/hooks/useFetch";
import {
  withdrawAccount,
  updateMyProfile,
  uploadMyProfilePhoto,
  getMyGroups,
} from "@/services/myPageService";
import { formatDotDate } from "@/utils/date";
import ImgUpload from "@/assets/web-icon/mypage-img-upload.svg";
import BubbleLoader from "@/components/common/BubbleLoader";
import EmptyState from "@/components/common/EmptyState";
import { ReadonlyField, InputField, ModalOverlay } from "./shared";
import MyRegistryPanel from "./MyRegistryPanel";

const GROUP_TYPE_LABEL = { REGION: "구역", DEPARTMENT: "부서", SMALL_GROUP: "소그룹" };

function IconUpload() {
  return <img src={ImgUpload} className="w-4 h-4" alt="" />;
}

export default function InfoTab({
  profile,
  userForm,
  setUserForm,
  onNavigateDept,
  onProfileSaved,
}) {
  const [modal, setModal] = useState(null);
  const fileInputRef = useRef(null);
  const { logout } = useAuth();
  const { church } = useChurch();
  const pushToast = useToast();
  const [saving, setSaving] = useState(false);
  const [photoUploading, setPhotoUploading] = useState(false);
  const [registryOpen, setRegistryOpen] = useState(false);

  // 모바일 "교적 정보" 섹션은 데스크톱의 별도 부서/직책 탭 내용을 병합해 보여준다.
  const { data: groups, loading: groupsLoading } = useFetch(() => getMyGroups(), [church.id], []);

  async function handleWithdraw() {
    try {
      await withdrawAccount(church.id);
      setModal("withdraw-done");
    } catch {
      pushToast("탈퇴 처리에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await updateMyProfile({
        // 백엔드는 빈 문자열("")을 유효성 오류로 보고, null/필드 생략만 "변경 없음"으로
        // 받아들인다 — 전화번호를 아직 등록하지 않은 사용자가 이름만 바꿔도 항상
        // 400으로 저장이 막히던 원인이 이것이었다.
        phone: userForm.phone.trim() || undefined,
        address: userForm.address,
      });
      pushToast("수정 요청을 제출했습니다. 관리자 승인 후 반영됩니다.");
      onProfileSaved?.();
    } catch (err) {
      console.error("[InfoTab] 내 정보 저장 실패:", err);
      pushToast("저장 실패, 다시 시도해 주세요.", "error");
    } finally {
      setSaving(false);
    }
  }

  async function handlePhotoChange(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      pushToast("이미지 파일만 업로드할 수 있습니다.", "error");
      return;
    }
    setPhotoUploading(true);
    try {
      await uploadMyProfilePhoto(file);
      pushToast("사진 변경 요청을 제출했습니다. 관리자 승인 후 반영됩니다.");
      onProfileSaved?.();
    } catch (err) {
      console.error("[InfoTab] 프로필 사진 업로드 실패:", err);
      pushToast("업로드에 실패했습니다. 잠시 후 다시 시도해 주세요.", "error");
    } finally {
      setPhotoUploading(false);
    }
  }

  function resetInfo() {
    setUserForm({
      name: profile?.name ?? "",
      phone: profile?.phone ?? "",
      address: profile?.address ?? "",
      currentPw: "",
      newPw: "",
    });
  }

  return (
    <>
      <button type="button" className="border rounded-lg px-4 py-2 mb-4 text-blue-7" onClick={() => setRegistryOpen((open) => !open)} aria-expanded={registryOpen}>내 교적·가족·공개 설정</button>
      {registryOpen && <MyRegistryPanel />}
      {/* ── Mobile ── */}
      <div className="md:hidden space-y-4">
        <section className="bg-bluegrey-1 rounded-xl p-4 flex items-center gap-3">
          <div className="relative shrink-0">
            <div className="w-14 h-14 rounded-full bg-grey-5 flex items-center justify-center text-body-2 font-bold text-white overflow-hidden">
              {profile?.profileImageUrl ? (
                <img src={profile.profileImageUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                (profile?.name ?? userForm.name)[0]
              )}
            </div>
            <button
              onClick={() => fileInputRef.current?.click()}
              disabled={photoUploading}
              aria-label="프로필 이미지 변경"
              className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-primary text-white flex items-center justify-center text-body-6 border-2 border-white disabled:opacity-50"
            >
              +
            </button>
          </div>
          <div className="min-w-0">
            <p className="text-body-3 font-bold text-grey-11 truncate">
              {profile?.name ?? userForm.name}
              <span className="font-normal text-body-5 text-grey-7 ml-0.5">님</span>
            </p>
            <p className="text-body-6 text-grey-6 mt-0.5 truncate">
              {profile?.role ?? "-"} | {profile?.region ?? "-"} | {profile?.smallGroup ?? "-"}
            </p>
          </div>
        </section>
        <section className="bg-white border border-bluegrey-2 rounded-xl p-4">
          <h2 className="text-body-3 font-bold text-grey-11 mb-3.5">기본 정보</h2>
          <div className="space-y-3">
            <ReadonlyField
              label="이름"
              value={profile?.name ?? userForm.name}
              note="이름은 교회 관리자에게 변경을 요청해 주세요."
            />
            <ReadonlyField label="이메일" value={profile?.email ?? "-"} />
            <ReadonlyField label="생년월일" value={formatDotDate(profile?.birthDate) || "-"} />
            <InputField
              label="휴대폰"
              value={userForm.phone}
              onChange={(e) => setUserForm((f) => ({ ...f, phone: e.target.value }))}
            />
            <InputField
              label="주소"
              value={userForm.address}
              onChange={(e) => setUserForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
        </section>

        <section className="bg-white border border-bluegrey-2 rounded-xl p-4">
          <h2 className="text-body-3 font-bold text-grey-11 mb-3.5">교적 정보</h2>
          <div className="space-y-3">
            <ReadonlyField label="등록일" value={formatDotDate(profile?.registeredAt) || "-"} />
            <ReadonlyField label="세례일" value={formatDotDate(profile?.baptismDate) || "-"} />
            <ReadonlyField
              label="직분 및 소속"
              value={
                [profile?.role, profile?.region, profile?.smallGroup].filter(Boolean).join(" | ") ||
                "-"
              }
            />
            <div>
              <label className="block text-body-6 text-grey-7 mb-1">참여 중인 부서</label>
              <div className="border border-grey-3 rounded-lg bg-bluegrey-1 divide-y divide-grey-2">
                {groupsLoading ? (
                  <div className="flex justify-center py-4">
                    <BubbleLoader size="sm" />
                  </div>
                ) : groups.length === 0 ? (
                  <EmptyState
                    message="참여 중인 부서 / 모임이 없습니다."
                    className="border-none min-h-0 py-3"
                  />
                ) : (
                  groups.map((g, i) => (
                    <div key={i} className="flex items-center justify-between px-4 py-2.5">
                      <span className="text-body-5 text-grey-9">{g.name}</span>
                      <span className="text-body-6 text-grey-5">
                        {GROUP_TYPE_LABEL[g.type] ?? g.type}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        </section>

        <section className="bg-white border border-bluegrey-2 rounded-xl p-4">
          <h2 className="text-body-3 font-bold text-grey-11 mb-3.5">비밀번호</h2>
          <div className="space-y-3">
            <InputField
              label="현재 비밀번호"
              type="password"
              value={userForm.currentPw}
              onChange={(e) => setUserForm((f) => ({ ...f, currentPw: e.target.value }))}
              placeholder="••••••••"
            />
            <InputField
              label="새 비밀번호"
              type="password"
              value={userForm.newPw}
              onChange={(e) => setUserForm((f) => ({ ...f, newPw: e.target.value }))}
              placeholder="8자 이상"
            />
          </div>
        </section>

        <button
          onClick={handleSave}
          disabled={saving}
          className="w-full bg-primary text-white rounded-xl py-3.5 text-body-4 font-semibold disabled:opacity-50"
        >
          {saving ? "저장 중..." : "저장하기"}
        </button>
        <button
          onClick={() => setModal("withdraw-confirm")}
          className="w-full text-center text-body-6 text-grey-5 underline py-1"
        >
          회원 탈퇴
        </button>
      </div>

      {/* ── Desktop ── */}
      <div className="hidden md:block space-y-5">
        {/* 내 프로필 */}
        <section className="bg-white border border-grey-3 rounded-2xl p-8">
          <div className="flex items-center justify-between mb-4 md:mb-6">
            <h2 className="text-sub-tit-4 font-bold text-grey-11">내 프로필</h2>
            <button
              onClick={() => setModal("withdraw-confirm")}
              className="text-body-5 text-grey-6 border border-grey-4 rounded-full px-4 py-1.5 hover:bg-grey-2 transition-colors"
            >
              회원 탈퇴
            </button>
          </div>
          <div className="flex items-center gap-5">
            <div className="w-20 h-20 rounded-full bg-grey-5 flex items-center justify-center text-headline-5 font-bold text-white shrink-0 overflow-hidden">
              {profile?.profileImageUrl ? (
                <img src={profile.profileImageUrl} alt="" className="w-full h-full object-cover" />
              ) : (
                (profile?.name ?? userForm.name)[0]
              )}
            </div>
            <div>
              <p className="text-body-3 font-bold text-grey-10 mb-1">
                {profile?.name ?? userForm.name}
              </p>
              <p className="text-body-5 text-grey-6 mb-3">
                JPG · PNG · 5MB 이하의 정사각형 이미지를 권장합니다.
              </p>
              <button
                onClick={() => fileInputRef.current?.click()}
                disabled={photoUploading}
                className="flex items-center gap-2 bg-primary text-white text-body-5 rounded-lg px-4 py-2 hover:bg-blue-8 transition-colors disabled:opacity-50"
              >
                <IconUpload />
                {photoUploading ? "업로드 중..." : "이미지 업로드"}
              </button>
            </div>
          </div>
        </section>

        {/* 기본 정보 */}
        <section className="bg-white border border-grey-3 rounded-2xl p-8">
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-6">기본 정보</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReadonlyField
                label="이름"
                value={profile?.name ?? userForm.name}
                note="이름은 교회 관리자에게 변경을 요청해 주세요."
              />
              <ReadonlyField
                label="생년월일"
                value={formatDotDate(profile?.birthDate) || "-"}
                note="※ 생년월일은 문의로 변경 가능합니다."
              />
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <InputField
                label="휴대폰"
                value={userForm.phone}
                onChange={(e) => setUserForm((f) => ({ ...f, phone: e.target.value }))}
              />
              <ReadonlyField label="이메일" value={profile?.email ?? "-"} />
            </div>
            <InputField
              label="주소"
              value={userForm.address}
              onChange={(e) => setUserForm((f) => ({ ...f, address: e.target.value }))}
            />
          </div>
        </section>

        {/* 교적 정보 */}
        <section className="bg-white border border-grey-3 rounded-2xl p-8">
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-6">교적 정보</h2>
          <div className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <ReadonlyField label="등록일" value={formatDotDate(profile?.registeredAt) || "-"} />
              <ReadonlyField label="세례일" value={formatDotDate(profile?.baptismDate) || "-"} />
            </div>
            <p className="text-body-5 text-grey-7">
              ※ 부서 · 직책 정보는 좌측{" "}
              <button onClick={onNavigateDept} className="font-semibold text-grey-9 underline">
                부서 / 직책
              </button>{" "}
              메뉴에서 확인하실 수 있습니다.
            </p>
          </div>
        </section>

        {/* 보안 */}
        <section className="bg-white border border-grey-3 rounded-2xl p-8">
          <h2 className="text-sub-tit-4 font-bold text-grey-11 mb-6">보안</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <InputField
              label="현재 비밀번호"
              type="password"
              value={userForm.currentPw}
              onChange={(e) => setUserForm((f) => ({ ...f, currentPw: e.target.value }))}
              placeholder="••••••••"
            />
            <InputField
              label="새 비밀번호"
              type="password"
              value={userForm.newPw}
              onChange={(e) => setUserForm((f) => ({ ...f, newPw: e.target.value }))}
              placeholder="8자 이상"
            />
          </div>
        </section>

        <div className="flex items-center justify-end gap-3">
          <button
            onClick={resetInfo}
            className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 transition-colors"
          >
            취소
          </button>
          <button
            onClick={handleSave}
            disabled={saving}
            className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 font-semibold disabled:opacity-50 hover:bg-blue-8 transition-colors"
          >
            {saving ? "저장 중..." : "저장하기"}
          </button>
        </div>
      </div>

      <input
        ref={fileInputRef}
        type="file"
        accept="image/*"
        onChange={handlePhotoChange}
        aria-label="프로필 사진 파일"
        className="hidden"
      />

      {modal === "withdraw-confirm" && (
        <ModalOverlay onClose={() => setModal(null)}>
          <div className="text-center pt-2">
            <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-3">
              회원 탈퇴를 진행하시겠습니까?
            </h3>
            <p className="text-body-5 text-grey-6 leading-relaxed mb-8">
              탈퇴를 진행하면 계정 정보가 즉시 삭제되며, 복구할 수 없습니다.
            </p>
            <div className="flex justify-center gap-3">
              <button
                onClick={() => setModal(null)}
                className="border border-grey-4 text-grey-8 rounded-full px-6 py-2.5 text-body-4 hover:bg-grey-1 transition-colors"
              >
                취소
              </button>
              <button
                onClick={handleWithdraw}
                className="bg-primary text-white rounded-full px-6 py-2.5 text-body-4 hover:bg-blue-8 transition-colors"
              >
                탈퇴 신청
              </button>
            </div>
          </div>
        </ModalOverlay>
      )}

      {modal === "withdraw-done" && (
        <ModalOverlay onClose={logout}>
          <div className="text-center pt-2">
            <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-3">
              회원 탈퇴가 완료되었습니다.
            </h3>
            <p className="text-body-5 text-grey-6 leading-relaxed mb-8">
              그동안 ToGather를 이용해 주셔서 감사합니다.
            </p>
            <button
              onClick={logout}
              className="bg-primary text-white rounded-full px-8 py-2.5 text-body-4 hover:bg-blue-8 transition-colors"
            >
              확인
            </button>
          </div>
        </ModalOverlay>
      )}
    </>
  );
}
