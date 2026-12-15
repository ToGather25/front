/**
 * Events Configuration
 */

// 교회마다 공통으로 쓰는 고정 분류 — 나머지(공동체)는 교회가 관리하는 실제 공동체
// 목록(getCommunities)에서 가져와 그 사이에 끼워 넣는다(buildEventCategories).
export const WORSHIP_CATEGORY = "예배";
export const CHURCH_WIDE_CATEGORY = "교회 전체";

/**
 * 관리자가 일정 등록 시 고를 수 있는 전체 분류(공동체 전부 포함, 제한 없음).
 * @param {{name:string}[]} communities - getCommunities(churchId) 응답
 * @returns {string[]}
 */
export function buildEventCategories(communities) {
  return [WORSHIP_CATEGORY, CHURCH_WIDE_CATEGORY, ...communities.map((c) => c.name)];
}

/**
 * 공개 "교회일정" 화면에서 뷰어에게 보여줄 분류 — 예배/교회 전체는 항상 보이고,
 * 로그인해서 교적부에 연결된 경우에만 "내 부서"/"내 구역"이 추가된다. 다른 부서·구역
 * 행사는 애초에 분류 목록에 없으니 필터로도 드러나지 않는다.
 * @param {{department?:string|null, region?:string|null}} [my]
 * @returns {string[]}
 */
export function buildVisibleCategories(my = {}) {
  return Array.from(
    new Set([WORSHIP_CATEGORY, CHURCH_WIDE_CATEGORY, my.department, my.region].filter(Boolean)),
  );
}

/** 고정 분류 2개만 전용 색상을 쓰고, 나머지(공동체·개인 부서/구역)는 DEFAULT_DEPARTMENT_STYLE로
 * 통일한다 — 공동체는 교회마다 달라 전부 색을 미리 정해둘 수 없다. */
export const DEPARTMENT_STYLES = {
  [WORSHIP_CATEGORY]: {
    chip: "bg-blue-1 text-blue-8",
    dot: "bg-blue-7",
    text: "text-blue-7",
  },
  [CHURCH_WIDE_CATEGORY]: {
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

/** 공동체별 색상 — 교회마다 공동체 수/이름이 달라 고정 매핑 대신 목록 안에서의
 * 순서(index)로 색을 순환 배정한다(같은 공동체는 매 렌더에서 같은 색을 유지). */
const COMMUNITY_PALETTE = [
  { chip: "bg-orange/20 text-orange", dot: "bg-orange", text: "text-orange" },
  { chip: "bg-green/20 text-green", dot: "bg-green", text: "text-green" },
  { chip: "bg-primary/10 text-primary", dot: "bg-primary", text: "text-primary" },
  { chip: "bg-bluegrey-2 text-bluegrey-7", dot: "bg-bluegrey-5", text: "text-bluegrey-7" },
];

/**
 * @param {string} dept
 * @param {{name:string}[]} [communities] - 넘기면 공동체별로 다른 색을 순환 배정한다.
 */
export const getDepartmentStyle = (dept, communities) => {
  if (DEPARTMENT_STYLES[dept]) return DEPARTMENT_STYLES[dept];
  if (communities) {
    const idx = communities.findIndex((c) => c.name === dept);
    if (idx !== -1) return COMMUNITY_PALETTE[idx % COMMUNITY_PALETTE.length];
  }
  return DEFAULT_DEPARTMENT_STYLE;
};

/** 검색 결과 정렬 옵션 */
export const EVENT_SORT_OPTIONS = [
  { value: "date", label: "일정 빠른순" },
  { value: "createdAt", label: "등록일 순" },
];
