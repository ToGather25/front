import api from "./api";

/** @typedef {{id:number, type:string, title?:string, content:string, status:string, memberName?:string, reply:{author:string,text:string}|null, createdAt:string}} AdminPrayer */
/** @typedef {{id:number, title:string, content:string, status:string, memberName?:string, answer:string|null, createdAt:string}} AdminMemberInquiry */

/** 기도/상담 전체 목록 (관리자) @returns {Promise<AdminPrayer[]>} */
export async function getAdminPrayers() {
  const res = await api.get(`/church/admin/prayers`);
  return res.data.data;
}

/** 기도/상담 답변 저장 (관리자) @param {number} id @param {string} text */
export async function replyToPrayer(id, text) {
  const res = await api.put(`/church/admin/prayers/${id}/reply`, { text });
  return res.data.data;
}

/** 교인 문의 전체 목록 (관리자). 엔티티엔 account_id가 있어서 누가 썼는지 DB에는 있지만,
 * 응답 DTO(MyPageUseCase.Inquiry/Prayer)가 account_id를 교적부 이름으로 조인해서 내려주지
 * 않아 memberName은 항상 비어 있다 — 의도된 비공개가 아니라 누락이다(백엔드에 추가
 * 요청해둠, docs/backend-requests.md 참고). @returns {Promise<AdminMemberInquiry[]>} */
export async function getAdminMemberInquiries() {
  const res = await api.get(`/church/admin/member-inquiries`);
  return res.data.data;
}

/** 교인 문의 답변 저장 (관리자) @param {number} id @param {string} answer */
export async function answerMemberInquiry(id, answer) {
  const res = await api.put(`/church/admin/member-inquiries/${id}/answer`, { answer });
  return res.data.data;
}
