// 관리자 사이드바(AdminLayout)가 각 관리 화면의 탭 목록을 depth 메뉴로 보여주기
// 위해 쓰는 단일 출처. 각 페이지의 탭 순서/라벨과 항상 같아야 하므로 페이지에서도
// 이 배열을 그대로 import해서 쓴다(oxlint react(only-export-components) 때문에
// 컴포넌트 파일에서 직접 export할 수 없어 분리함).
export const WORSHIP_TABS = ["예배 목록", "등록 예정", "예배 종류 설정"];

export const CHURCH_INTRO_TABS = [
  "인사말",
  "교회 비전",
  "교회 연혁",
  "섬기는 사람들",
  "층별 안내",
  "오시는 길",
  "차량운행 안내",
  "주일학교",
  "전도회 소개",
  "국내외 사역",
  "선교지 소식",
  "구역모임",
  "제자훈련",
  "양육프로그램",
];

export const MEMBER_TABS = [
  "교인 목록",
  "교인 변경 요청",
  "가입 승인 대기",
  "소속",
  "교적부 설정",
  "엑셀 이관",
];
