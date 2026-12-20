/**
 * 선교 보고 제출 링크(선교사별 1회용 임시 링크) + 승인 대기 큐.
 * @typedef {{ id:number, type:string, featured:boolean, title:string, body:string,
 *   date:string, author:string, boardType:string, imageUrls:string[], status:string }} PendingMissionReport
 */

import api from "./api";

/**
 * 선교 보고 제출 링크 발급 (관리자)
 * @param {string} churchId
 * @param {string} missionaryName
 * @returns {Promise<{token:string, missionaryName:string, expiresAt:string}>}
 */
export async function issueMissionReportInvite(churchId, missionaryName,memberId) {
  const res = await api.post(`/church/admin/mission-report-invites`, { missionaryName,...(memberId?{memberId}:{}) });
  return res.data.data;
}

/**
 * 승인 대기 중인 선교 보고 목록 (관리자) — 관리자 세션으로 테넌트가 결정되므로 churchId가 필요 없다.
 * @returns {Promise<PendingMissionReport[]>}
 */
export async function getPendingMissionReports() {
  const res = await api.get(`/church/admin/notices`, {
    params: { boardType: "MISSION_NEWS", status: "PENDING", limit: 50 },
  });
  return res.data.data;
}

/**
 * 선교 보고 승인 — PENDING → PUBLISHED (관리자)
 * @param {string} churchId
 * @param {string} publicId
 */
export async function approveMissionReport(churchId, publicId) {
  const res = await api.patch(`/church/admin/notices/${publicId}/approve`);
  return res.data.data;
}

/**
 * 제출 링크 토큰 검증 (공개, 로그인 불필요)
 * @param {string} churchId
 * @param {string} token
 * @returns {Promise<{missionaryName:string}>}
 */
export async function getMissionReportInvite(churchId, token) {
  const res = await api.get(`/churches/${churchId}/mission-report-invites/${token}`);
  return res.data.data;
}

/**
 * 선교 보고 제출 (공개, 로그인 불필요) — 사진 여러 장 포함 multipart
 * @param {string} churchId
 * @param {string} token
 * @param {{ title:string, content:string, images:File[] }} payload
 */
export async function submitMissionReport(churchId, token, { title, content, images }) {
  const formData = new FormData();
  formData.append("title", title);
  formData.append("content", content);
  images.forEach((file) => formData.append("images", file));
  await api.post(`/churches/${churchId}/mission-report-invites/${token}/submissions`, formData, {
    headers: { "Content-Type": "multipart/form-data" },
    timeout: 60_000,
  });
}
