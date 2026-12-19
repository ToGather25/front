// church.nav 하위 메뉴(관리자 메뉴관리에서 라벨/순서/노출을 바꿀 수 있는 탭들)를 실제
// 페이지 콘텐츠에 연결하는 기준 카탈로그. 여기 적힌 code는 서버의 church_menu.code가
// 아니라 이 프론트 안에서만 쓰는 식별자다 — 교회마다 church_menu.code가 서로 다른
// 체계로 심어져 있어(의미 있는 이름이 아니라 INTRO_1, INTRO_2 같은 번호인 경우도 있다)
// 백엔드 code로는 콘텐츠를 구분할 수 없다. 대신 라벨 텍스트를 이 카탈로그와 매칭해서
// code를 찾는다(useNavTabs.canonicalTabCode 참고) — 라벨은 교회마다 완전히 다른
// 글자로 바뀌는 일이 거의 없기 때문이다.
//
// 페이지 쪽 콘텐츠 분기와 RootLayout(헤더/사이드바 메뉴 링크)이 같은 카탈로그를
// 참조해야 "메뉴에서 탭을 눌렀을 때"와 "탭 바에서 직접 눌렀을 때" 항상 같은 콘텐츠로
// 연결된다.
export const INTRO_TABS = [
  { code: "INTRO_GREETING", label: "인사말" },
  { code: "INTRO_VISION", label: "교회 비전" },
  { code: "INTRO_HISTORY", label: "교회 연혁" },
  { code: "INTRO_STAFF", label: "섬기는 사람들" },
  { code: "INTRO_FLOOR", label: "층별 안내" },
  { code: "INTRO_DIRECTION", label: "오시는 길" },
  { code: "INTRO_SHUTTLE", label: "차량운행 안내" },
];

export const WORSHIP_TABS = [
  { code: "WORSHIP_GUIDE", label: "예배 안내" },
  { code: "WORSHIP_LIVE", label: "라이브 방송" },
  { code: "WORSHIP_VIDEO", label: "예배 목록" },
  { code: "WORSHIP_JUBO", label: "스마트 주보" },
];

export const MISSION_TABS = [
  { code: "MISSION_INTRO", label: "전도회 소개" },
  { code: "MISSION_DOMESTIC", label: "국내외 사역" },
  { code: "MISSION_NEWS", label: "선교지 소식" },
];

export const NURTURE_TABS = [
  { code: "NURTURE_DISTRICT", label: "구역모임" },
  { code: "NURTURE_DEVOTION", label: "오늘의 묵상" },
  { code: "NURTURE_DISCIPLE", label: "제자훈련" },
  { code: "NURTURE_PROGRAM", label: "양육프로그램" },
  { code: "NURTURE_BOARD", label: "양육/훈련 게시판" },
  { code: "NURTURE_BIBLE", label: "성경읽기/쓰기" },
];

// RootLayout의 메뉴 링크가 상위 메뉴 라벨로 해당 카탈로그를 찾을 때 쓴다.
export const NAV_TAB_CATALOG_BY_MENU_LABEL = {
  교회소개: INTRO_TABS,
  "예배·방송": WORSHIP_TABS,
  "전도·선교": MISSION_TABS,
  "양육·훈련": NURTURE_TABS,
};
