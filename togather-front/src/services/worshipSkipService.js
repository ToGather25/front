import api from "./api";

/**
 * @typedef {{ id: number, worshipType: string, date: string }} WorshipSkip
 */

/**
 * 휴회 목록 조회 (관리자)
 * @param {{ dateFrom: string, dateTo: string }} params - "YYYY-MM-DD"
 * @returns {Promise<WorshipSkip[]>}
 */
export async function getWorshipSkips(churchId, { dateFrom, dateTo }) {
  const res = await api.get(`/church/admin/worship-skips`, { params: { dateFrom, dateTo } });
  return res.data.data;
}

/** @returns {Promise<WorshipSkip>} */
export async function createWorshipSkip(churchId, { worshipType, date }) {
  const res = await api.post(`/church/admin/worship-skips`, { worshipType, date });
  return res.data.data;
}

export async function deleteWorshipSkip(churchId, id) {
  await api.delete(`/church/admin/worship-skips/${id}`);
}
