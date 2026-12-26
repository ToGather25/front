import api from "./api";
import { patchChurchCache } from "@/contexts/ChurchContext";

/**
 * @typedef {{ name: string, time: string, location: string }} WorshipScheduleEntry
 * @typedef {{ regular: WorshipScheduleEntry[], departments: WorshipScheduleEntry[] }} WorshipSchedule
 */

/**
 * 예배 시간표 조회 — 공개. 현재 교회는 호스트/X-Church-Id로 식별된다.
 * @returns {Promise<WorshipSchedule>}
 */
export async function getWorshipSchedule() {
  const res = await api.get(`/church/worship-schedule`);
  return res.data.data;
}

/**
 * 예배 시간표 통째 교체 (관리자)
 * @param {WorshipSchedule} payload
 */
export async function updateWorshipSchedule(payload) {
  const res = await api.put(`/church/admin/worship-schedule`, payload);
  // ChurchContext 부팅 시 병합 규칙과 동일하게, 정기예배가 비어 있으면 교체하지 않는다
  // (홈/주보 등 church.worshipSchedule을 읽는 공개 화면이 재로그인 전까지 저장 전 값을 보여주는
  // 문제를 막는다 — ChurchProvider는 부팅 시 한 번만 조회하고 다시 조회하지 않는다).
  if (res.data.data?.regular?.length) patchChurchCache("worshipSchedule", res.data.data);
  return res.data.data;
}
