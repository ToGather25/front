import api from "./api";

/** @typedef {{id:number, type:string, title?:string, content:string, status:string, memberName?:string, reply:{author:string,text:string}|null, createdAt:string}} AdminPrayer */
/** @typedef {{id:number, title:string, content:string, status:string, memberName?:string, answer:string|null, answerAuthor?:string|null, createdAt:string}} AdminMemberInquiry */

/** 기도/상담 전체 목록 (관리자) @returns {Promise<AdminPrayer[]>} */
export async function getAdminPrayers() {
  const res = await api.get(`/church/admin/prayers`);
  return res.data.data;
}

/** 기도/상담 답변 저장 (관리자) @param {number} id @param {string} author 답변 작성자 이름 @param {string} text */
export async function replyToPrayer(id, author, text,memberId) {
  const res = await api.put(`/church/admin/prayers/${id}/reply`, { author, text,...(memberId!==undefined?{memberId}:{}) });
  return res.data.data;
}

/** 교인 문의 전체 목록 (관리자) — account_id를 교적부 이름으로 조인한 memberName을
 * 응답에 포함한다(백엔드 PR bfa8dd2, 2026-12-05). 계정이 교적부에
 * 연동되지 않았으면 "교적부 미연동"으로 내려온다. @returns {Promise<AdminMemberInquiry[]>} */
export async function getAdminMemberInquiries() {
  const res = await api.get(`/church/admin/member-inquiries`);
  return res.data.data;
}

/** 교인 문의 답변 저장 (관리자) @param {number} id @param {string} author 답변 작성자 이름 @param {string} answer */
export async function answerMemberInquiry(id, author, answer,memberId) {
  const res = await api.put(`/church/admin/member-inquiries/${id}/answer`, { author, answer,...(memberId!==undefined?{memberId}:{}) });
  return res.data.data;
}
