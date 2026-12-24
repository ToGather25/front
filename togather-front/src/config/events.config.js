/**
 * Events Configuration
 */

// 교회마다 공통으로 쓰는 고정 분류 — 나머지(공동체)는 교회가 관리하는 실제 공동체
// 목록(getCommunities)에서 가져와 그 사이에 끼워 넣는다(buildEventCategories).
export const WORSHIP_CATEGORY = "예배";
export const CHURCH_WIDE_CATEGORY = "교회 행사";

/**
 * 관리자가 일정 등록 시 고를 수 있는 전체 분류(공동체 전부 포함, 제한 없음).
 * @param {{name:string}[]} communities - getCommunities(churchId) 응답
 * @returns {string[]}
 */
export function buildEventCategories(communities) {
  return [WORSHIP_CATEGORY, CHURCH_WIDE_CATEGORY, ...communities.map((c) => c.name)];
}

/**
 * 공개 "교회일정" 화면에서 뷰어에게 보여줄 분류 — 예배/교회 행사는 항상 보이고,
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
 * 통일한다 — 공동체는 교회마다 달라 전부 색을 미리 정해둘 수 없다. `vivid`는 체크서클 배경처럼
 * 진하고 또렷한 색, `chip`은 그 색의 옅은 버전(배경)+진한 버전(글자) 조합이라 `vivid`와 항상
 * 같은 색 계열로 맞물린다(하나는 Tailwind 토큰, 하나는 임의값이라 서로 다른 색 체계였던 게
 * "배경색이 탁해 보인다"는 피드백의 원인이었음 — 전부 같은 hex 쌍에서 파생시켜 해결). */
export const DEPARTMENT_STYLES = {
  [WORSHIP_CATEGORY]: {
    chip: "bg-[#DFEAFD] text-[#4B84DD]",
    chipBg: "bg-[#DFEAFD]",
    dot: "bg-[#4B84DD]",
    text: "text-[#4B84DD]",
    vivid: "#4B84DD",
  },
  [CHURCH_WIDE_CATEGORY]: {
    chip: "bg-[#FDE5E5] text-[#E0575D]",
    chipBg: "bg-[#FDE5E5]",
    dot: "bg-[#E0575D]",
    text: "text-[#E0575D]",
    vivid: "#E0575D",
  },
};

export const DEFAULT_DEPARTMENT_STYLE = {
  chip: "bg-bluegrey-1 text-bluegrey-7",
  chipBg: "bg-bluegrey-1",
  dot: "bg-bluegrey-5",
  text: "text-bluegrey-7",
  vivid: "#6477a0",
};

/** 공동체·개인 부서/구역 색상 — 교회마다 공동체 수/이름이 달라 고정 매핑 대신 목록 안에서의
 * 순서(index)로 색을 순환 배정한다(같은 이름은 매 렌더에서 같은 색을 유지). */
const COMMUNITY_PALETTE = [
  {
    chip: "bg-[#E2F3E6] text-[#3FA263]",
    chipBg: "bg-[#E2F3E6]",
    dot: "bg-[#3FA263]",
    text: "text-[#3FA263]",
    vivid: "#3FA263",
  },
  {
    chip: "bg-[#FFF0D4] text-[#E3A02C]",
    chipBg: "bg-[#FFF0D4]",
    dot: "bg-[#E3A02C]",
    text: "text-[#E3A02C]",
    vivid: "#E3A02C",
  },
  {
    chip: "bg-[#EFE9FE] text-[#8B5CF6]",
    chipBg: "bg-[#EFE9FE]",
    dot: "bg-[#8B5CF6]",
    text: "text-[#8B5CF6]",
    vivid: "#8B5CF6",
  },
  {
    chip: "bg-[#DBF5F2] text-[#14B8A6]",
    chipBg: "bg-[#DBF5F2]",
    dot: "bg-[#14B8A6]",
    text: "text-[#14B8A6]",
    vivid: "#14B8A6",
  },
  {
    chip: "bg-[#FCE7F3] text-[#EC4899]",
    chipBg: "bg-[#FCE7F3]",
    dot: "bg-[#EC4899]",
    text: "text-[#EC4899]",
    vivid: "#EC4899",
  },
  {
    chip: "bg-[#E0E7FF] text-[#6366F1]",
    chipBg: "bg-[#E0E7FF]",
    dot: "bg-[#6366F1]",
    text: "text-[#6366F1]",
    vivid: "#6366F1",
  },
  {
    chip: "bg-[#E0F2FE] text-[#0EA5E9]",
    chipBg: "bg-[#E0F2FE]",
    dot: "bg-[#0EA5E9]",
    text: "text-[#0EA5E9]",
    vivid: "#0EA5E9",
  },
  {
    chip: "bg-[#FDECD8] text-[#C2703D]",
    chipBg: "bg-[#FDECD8]",
    dot: "bg-[#C2703D]",
    text: "text-[#C2703D]",
    vivid: "#C2703D",
  },
];

/**
 * @param {string} dept
 * @param {({name:string}|string)[]} [extras] - 고정 분류 2개를 뺀 나머지 분류 목록(공동체
 *   객체 배열 또는 이름 문자열 배열 둘 다 가능). 넘기면 그 안에서의 순서로 색을 순환 배정한다.
 */
export const getDepartmentStyle = (dept, extras) => {
  if (DEPARTMENT_STYLES[dept]) return DEPARTMENT_STYLES[dept];
  if (extras) {
    const idx = extras.findIndex((c) => (typeof c === "string" ? c : c?.name) === dept);
    if (idx !== -1) return COMMUNITY_PALETTE[idx % COMMUNITY_PALETTE.length];
  }
  return DEFAULT_DEPARTMENT_STYLE;
};

/** 검색 결과 정렬 옵션 */
export const EVENT_SORT_OPTIONS = [
  { value: "date", label: "일정 빠른순" },
  { value: "createdAt", label: "등록일 순" },
];
