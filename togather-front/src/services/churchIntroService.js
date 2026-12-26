import api from "./api";
import { patchChurchCache } from "@/contexts/ChurchContext";

/**
 * 교회소개 콘텐츠(섹션별 JSONB passthrough) — 백엔드가 프론트 shape 그대로 저장/반환한다.
 *
 * @typedef {"GREETING"|"VISION"|"HISTORY"|"STAFF"|"FLOOR_GUIDE"|"DIRECTIONS"|"SHUTTLE"|"PARKING"|
 *   "SUNDAY_SCHOOL"|"EVANGELISM"|"MISSIONS"|"DISTRICT_MEETINGS"|"DISCIPLE_TRAINING"|"NURTURE_PROGRAMS"} IntroSectionType
 */

/** 백엔드 섹션 타입 → church(config) 키. ChurchProvider가 이 표로 응답을 병합한다. */
export const INTRO_SECTION_TO_CONFIG_KEY = {
  GREETING: "greeting",
  VISION: "vision",
  HISTORY: "history",
  STAFF: "staff",
  FLOOR_GUIDE: "floorGuide",
  DIRECTIONS: "publicTransit",
  SHUTTLE: "transportGuide",
  PARKING: "parking",
  SUNDAY_SCHOOL: "sundaySchool",
  EVANGELISM: "evangelism",
  MISSIONS: "missions",
  DISTRICT_MEETINGS: "districtMeetings",
  DISCIPLE_TRAINING: "discipleTraining",
  NURTURE_PROGRAMS: "nurturePrograms",
};

/**
 * 설정된 교회소개 섹션 전체 조회 — 공개.
 * 설정되지 않은 섹션은 응답에 아예 없다(= 프론트 기본값 유지).
 * @param {string|number} churchId
 * @returns {Promise<Record<IntroSectionType, unknown>>}
 */
export async function getChurchIntro(churchId) {
  const res = await api.get(`/churches/${churchId}/intro`);
  return res.data.data ?? {};
}

/**
 * 교회소개 섹션 upsert (관리자).
 * @param {IntroSectionType} section
 * @param {unknown} content
 */
export async function updateChurchIntroSection(section, content) {
  await api.put(`/church/admin/intro/${section}`, content);
  patchChurchCache(INTRO_SECTION_TO_CONFIG_KEY[section], content);
}

/**
 * 교회소개 섹션 부분 수정 (관리자) — 생략한 키는 보존하고 null인 키는 삭제한다.
 * 현재는 HISTORY의 foundedDate 편집에만 쓴다(연혁 PUT 전체교체와 별도로).
 * @param {IntroSectionType} section
 * @param {Record<string, unknown>} patch
 */
export async function patchChurchIntroSection(section, patch) {
  await api.patch(`/church/admin/intro/${section}`, patch);
  patchChurchCache(INTRO_SECTION_TO_CONFIG_KEY[section], (prev) => {
    const merged = { ...prev };
    for (const [k, v] of Object.entries(patch)) {
      if (v == null) delete merged[k];
      else merged[k] = v;
    }
    return merged;
  });
}
