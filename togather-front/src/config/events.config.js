/**
 * Events Configuration
 */

// 교회마다 공통으로 쓰는 고정 분류 — 나머지(공동체)는 교회가 관리하는 실제 공동체
// 목록(getCommunities)에서 가져와 그 사이에 끼워 넣는다(buildEventCategories).
export const WORSHIP_CATEGORY = "예배";
export const MY_COMMUNITY_CATEGORY = "내 공동체";

/**
 * @param {{name:string}[]} communities - getCommunities(churchId) 응답
 * @returns {string[]}
 */
export function buildEventCategories(communities) {
  return [WORSHIP_CATEGORY, ...communities.map((c) => c.name), MY_COMMUNITY_CATEGORY];
}

/** 고정 분류 2개만 전용 색상을 쓰고, 나머지 공동체는 DEFAULT_DEPARTMENT_STYLE로 통일한다
 * — 공동체는 교회마다 달라 전부 색을 미리 정해둘 수 없다. */
export const DEPARTMENT_STYLES = {
  [WORSHIP_CATEGORY]: {
    chip: "bg-blue-1 text-blue-8",
    dot: "bg-blue-7",
    text: "text-blue-7",
  },
  [MY_COMMUNITY_CATEGORY]: {
    chip: "bg-point-1 text-point-8",
    dot: "bg-point-7",
    text: "text-point-8",
  },
};

export const DEFAULT_DEPARTMENT_STYLE = {
  chip: "bg-bluegrey-1 text-bluegrey-7",
  dot: "bg-bluegrey-5",
  text: "text-bluegrey-7",
};

export const getDepartmentStyle = (dept) => DEPARTMENT_STYLES[dept] ?? DEFAULT_DEPARTMENT_STYLE;

/** 검색 결과 정렬 옵션 */
export const EVENT_SORT_OPTIONS = [
  { value: "date", label: "일정 빠른순" },
  { value: "createdAt", label: "등록일 순" },
];
