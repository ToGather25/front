import api from "./api";

/**
 * @typedef {{ name:string, shortName:string, address:string, tel:string, fax:string,
 *   email:string, pastor:string, denomination:string, youtubeUrl:string,
 *   youtubeChannelId:string }} ChurchAdminInfo
 */

/**
 * 교회 기본 정보 조회 (교회 관리자, CHURCH_ADMIN 전용)
 * @returns {Promise<ChurchAdminInfo>}
 */
export async function getChurchAdminInfo() {
  const res = await api.get(`/church/admin/church-info`);
  return res.data.data;
}

/**
 * 교회 기본 정보 부분 수정 (교회 관리자, CHURCH_ADMIN 전용) — 운영 상태/도메인/권한은
 * 이 엔드포인트로 바꿀 수 없다(플랫폼 관리자 전용 영역).
 * @param {Partial<ChurchAdminInfo>} fields
 * @returns {Promise<ChurchAdminInfo>}
 */
export async function updateChurchAdminInfo(fields) {
  const res = await api.put(`/church/admin/church-info`, fields);
  return res.data.data;
}
