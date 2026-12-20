/**
 * @typedef {{ id:number, type:string, featured:boolean, title:string,
 *   body:string, date:string, author:string }} Notice
 */

import api from "./api";

/**
 * 공지 목록 조회
 * @param {string} churchId
 * @param {{ page?:number, limit?:number }} params
 * @returns {Promise<Notice[]>}
 */
export async function getNotices(churchId, params = {}) {
  // 프론트는 1-based page를 쓰지만 백엔드(Spring Data)는 0-based라 여기서 변환한다.
  const { page, ...rest } = params;
  const res = await api.get(`/churches/${churchId}/notices`, {
    params: page != null ? { ...rest, page: page - 1 } : rest,
  });
  return {
    data: res.data.data,
    total: res.data.total ?? res.data.data?.length ?? 0,
  };
}

/**
 * 공지 등록 (관리자)
 * @param {string} churchId
 * @param {{ type:string, title:string, body:string, author:string, featured:boolean }} payload
 * @returns {Promise<{noticeId:number|string, title:string, content:string, createdAt:string}>}
 */
export async function createNotice(churchId, payload) {
  const res = await api.post(`/church/admin/notices`, {
    title: payload.title,
    content: payload.body,
    type: payload.type,
    featured: payload.featured,
    author: payload.author,
    ...(payload.authorMemberId ? {authorMemberId:payload.authorMemberId} : {}),
  });
  return res.data.data;
}

/**
 * 공지 수정 (관리자) — 백엔드가 title/content/featured를 받는다. type/author는 등록 시에만 정해진다.
 * @param {string} churchId
 * @param {number|string} noticeId
 * @param {{ title:string, body:string, featured:boolean }} payload
 * @returns {Promise<Notice|null>}
 */
export async function updateNotice(churchId, noticeId, payload) {
  const res = await api.patch(`/church/admin/notices/${noticeId}`, {
    title: payload.title,
    content: payload.body,
    featured: payload.featured,
  });
  if(Object.prototype.hasOwnProperty.call(payload,"authorMemberId")) {
    await api.put(`/church/admin/notices/${noticeId}/author`,{memberId:payload.authorMemberId || null,name:payload.author});
  }
  return res.data.data;
}

/**
 * 공지 삭제 (관리자)
 * @param {string} churchId
 * @param {number|string} noticeId
 */
export async function deleteNotice(churchId, noticeId) {
  await api.delete(`/church/admin/notices/${noticeId}`);
  return { success: true };
}
