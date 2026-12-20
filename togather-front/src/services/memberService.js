import api from "./api";

/**
 * @typedef {Object} DirectoryEntry
 * @property {string} id          - UUID
 * @property {string} name
 * @property {string} role        - 직분
 * @property {string} region      - 구역
 * @property {string} department  - 부서
 * @property {string} smallGroup  - 소그룹
 * @property {string} [phone]        - 연락용 전화번호
 * @property {string} [email]        - 연락용 이메일
 * @property {string} [addressSummary] - 동/읍/면까지만 자른 요약 주소
 *
 * @typedef {Object} MemberSummary
 * @property {string} id            - UUID(더미는 "m1" 형태 문자열)
 * @property {string} name
 * @property {string} birthDate     - "YYYY-MM-DD"
 * @property {string} phone         - 목록: 중간 마스킹, 상세: 원문
 * @property {boolean} newcomer
 * @property {string} registeredAt  - ISO datetime
 */

const DEFAULT_SIZE = 20;

/**
 * 교적부 명부 조회 (로그인한 교인이면 접근 가능)
 *
 * 전화번호·연락용 이메일·요약 주소(동/읍/면까지)는 교인 간 연락 용도로 포함되지만,
 * 상세 주소·생년월일·메모 등 그 외 개인정보는 CHURCH_ADMIN으로 로그인했을 때만
 * 서버가 채워 보낸다(백엔드 PR bfa8dd2, 2026-12-05).
 * @returns {Promise<DirectoryEntry[]>}
 */
export async function getMemberDirectory() {
  const res = await api.get(`/church/members`);
  return res.data.data;
}

export async function getDirectoryMember(publicId) {
  const res = await api.get(`/church/members/${encodeURIComponent(publicId)}`);
  return res.data.data;
}

/**
 * 교적부 목록 조회 (관리자, CHURCH_ADMIN 전용)
 * @param {string} churchId
 * @param {{ keyword?:string, page?:number, size?:number }} params - page는 1-based(프론트 관례)
 * @returns {Promise<{ members: MemberSummary[], pageInfo: object }>}
 */
export async function getMembers(churchId, { keyword, page = 1, size = DEFAULT_SIZE } = {}) {
  const res = await api.get(`/church/admin/members`, {
    params: { keyword: keyword || undefined, page: page - 1, size },
  });
  return { members: res.data.data.content, pageInfo: res.data.data.pageInfo };
}

/**
 * 교적부 상세 조회 (관리자, CHURCH_ADMIN 전용)
 * @param {string} churchId
 * @param {string} publicId
 * @returns {Promise<MemberSummary & { hasAccount:boolean }>}
 */
export async function getMemberDetail(churchId, publicId) {
  const res = await api.get(`/church/admin/members/${publicId}`);
  return res.data.data;
}

/**
 * @typedef {Object} MemberEditPayload
 * @property {string} name
 * @property {string} phone
 * @property {string} [birthDate]
 * @property {boolean} [newcomer]
 * @property {string} [role]
 * @property {string} [region]
 * @property {string} [department]
 * @property {string} [smallGroup]
 * @property {string} [email]
 * @property {string} [address]
 * @property {string} [baptismDate]
 * @property {string} [note]
 */

/**
 * 교적부 등록 (관리자, CHURCH_ADMIN 전용)
 * @param {string} churchId
 * @param {MemberEditPayload} payload
 */
export async function createMember(churchId, payload) {
  const res = await api.post(`/church/admin/members`, payload);
  return res.data.data;
}

/**
 * 교적부 수정 (관리자, CHURCH_ADMIN 전용) — 전체 필드 교체(PATCH지만 바디는 전체 값).
 * @param {string} churchId
 * @param {string} publicId
 * @param {MemberEditPayload} payload
 */
export async function updateMember(churchId, publicId, payload) {
  const res = await api.patch(`/church/admin/members/${publicId}`, payload);
  return res.data.data;
}

/**
 * 교적부 삭제(소프트) (관리자, CHURCH_ADMIN 전용)
 * @param {string} churchId
 * @param {string} publicId
 */
export async function deleteMember(churchId, publicId) {
  await api.delete(`/church/admin/members/${publicId}`);
}

/** @typedef {{id:number, memberId:string, memberName:string, status:string, currentRegion:string|null, currentDepartment:string|null, currentSmallGroup:string|null, requestedRegion:string|null, requestedDepartment:string|null, requestedSmallGroup:string|null, requestedAt:string}} MemberChangeRequestItem */

/**
 * 처리 대기 중인 부서/직책(구역·소그룹) 변경 신청 목록 (관리자, CHURCH_ADMIN 전용)
 * @returns {Promise<MemberChangeRequestItem[]>}
 */
export async function getMemberChangeRequests() {
  const res = await api.get(`/church/admin/member-change-requests`);
  return res.data.data;
}

/**
 * 변경 신청 승인 — 교적부에 바로 반영된다. (관리자, CHURCH_ADMIN 전용)
 * @param {number} requestId
 * @param {string} processedBy - 처리한 관리자 이름(표시용)
 */
export async function approveMemberChangeRequest(requestId, processedBy) {
  const res = await api.post(`/church/admin/member-change-requests/${requestId}/approve`, {
    processedBy,
  });
  return res.data.data;
}

/**
 * 변경 신청 거절 — 교적부는 건드리지 않는다. (관리자, CHURCH_ADMIN 전용)
 * @param {number} requestId
 * @param {string} processedBy
 */
export async function rejectMemberChangeRequest(requestId, processedBy) {
  const res = await api.post(`/church/admin/member-change-requests/${requestId}/reject`, {
    processedBy,
  });
  return res.data.data;
}
