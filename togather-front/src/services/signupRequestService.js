import api from "./api";

/**
 * 교회 가입 승인 (CHURCH_ADMIN 전용)
 *
 * @typedef {Object} SignupRequestItem
 * @property {number} requestId
 * @property {string} name
 * @property {string} phone        - 관리자 식별 목적상 원문
 * @property {string} birthDate    - "YYYY-MM-DD"
 * @property {boolean} newcomer
 * @property {"PENDING"|"APPROVED"|"REJECTED"} status
 * @property {string} requestedAt  - ISO datetime
 */

/**
 * 가입 요청 목록 — 요청 시각 오름차순(FIFO)
 * @param {"PENDING"|"APPROVED"|"REJECTED"} status
 * @returns {Promise<SignupRequestItem[]>}
 */
export async function getSignupRequests(status = "PENDING") {
  const res = await api.get(`/church/admin/signup-requests`, { params: { status } });
  return res.data.data;
}

/**
 * 가입 승인 — 이름+생년월일로 교적부를 대조한다. 후보가 정확히 1명이면 바로 계정이 생성되지만(status
 * "APPROVED"), 후보가 없으면("NEEDS_REGISTRATION_CONFIRM") confirmNewRegistration:true로, 2명
 * 이상이면("NEEDS_CANDIDATE_SELECTION", candidates 중 하나) memberRegistryId로 다시 호출해야 승인된다.
 * @param {number} requestId
 * @param {{memberRegistryId?: number, confirmNewRegistration?: boolean}} [options]
 * @returns {Promise<{accountId:number|null, completionToken:string|null,
 *   status:"APPROVED"|"NEEDS_REGISTRATION_CONFIRM"|"NEEDS_CANDIDATE_SELECTION",
 *   candidates:Array<{memberRegistryId:number, name:string, birthDate:string, phone:string}>}>}
 */
export async function approveSignupRequest(requestId, options) {
  const res = await api.post(`/church/admin/signup-requests/${requestId}/approve`, options);
  return res.data.data;
}

/** 가입 거절 @param {number} requestId */
export async function rejectSignupRequest(requestId) {
  await api.post(`/church/admin/signup-requests/${requestId}/reject`);
}
