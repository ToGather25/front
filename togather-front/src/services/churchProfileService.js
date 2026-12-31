import api from "./api";
import { patchChurchCache } from "@/contexts/ChurchContext";
import defaultConfig from "@/config/church.config";

/**
 * @typedef {{ representativeImageUrl: string|null, slogan: string|null,
 *   offeringBankName: string|null, offeringAccountNumber: string|null,
 *   offeringAccountHolder: string|null, offeringNote: string|null,
 *   instagramUrl: string|null, websiteUrl: string|null,
 *   appIconUrl: string|null, faviconUrl: string|null,
 *   devotionUrl: string|null }} ChurchProfile
 */

/**
 * 교회 프로필(메인화면 대표이미지/슬로건) 조회 — 공개
 * @param {string} churchId
 * @returns {Promise<ChurchProfile>}
 */
// oxlint-disable-next-line no-unused-vars
export async function getChurchProfile(churchId) {
  const res = await api.get(`/church/profile`);
  return res.data.data;
}

/**
 * 교회 프로필 부분 수정 (관리자) — 생략한 필드는 보존하고, null인 필드는 삭제한다.
 * @param {string} churchId
 * @param {Partial<ChurchProfile>} payload
 * @returns {Promise<ChurchProfile>}
 */
export async function updateChurchProfile(churchId, payload) {
  const res = await api.patch(`/church/admin/profile`, payload);
  const profileData = res.data.data;
  // ChurchContext 부팅 시 병합 규칙과 동일하게 profile·social.instagram·mainBanner.title을
  // 함께 갱신한다(MainBanner/Footer 등 church.profile·social.instagram·mainBanner를 읽는
  // 공개 화면이 재로그인 전까지 저장 전 값을 보여주는 문제를 막는다).
  patchChurchCache("profile", profileData);
  patchChurchCache("social", (prev) => ({ ...prev, instagram: profileData.instagramUrl ?? null }));
  patchChurchCache("mainBanner", (prev) => ({
    ...prev,
    title: profileData.slogan || defaultConfig.mainBanner.title,
  }));
  return profileData;
}
