import JuboV1Page1 from "./JuboV1Page1";
import JuboV1Page2 from "./JuboV1Page2";
import JuboV1Page3 from "./JuboV1Page3";
import JuboV1Page4 from "./JuboV1Page4";

// version1(4페이지) 템플릿의 페이지 순서/구성 — juboPages.js(JUBO_PAGES_V2)의 4페이지 버전.
// topics: 모바일 TabBar(예배/소식/봉사/예물/후원)와 검색(search.config.js)이 특정 주제로
// 바로 이동할 때 쓰는 공용 키 — 4페이지 템플릿엔 "봉사"/"후원" 전용 섹션이 없다.
export const JUBO_PAGES_V1 = [
  { id: "v1-page1", title: "표지 · 주일예배", Component: JuboV1Page1, topics: ["예배"] },
  { id: "v1-page2", title: "교회소식 · 조모임 · 헌금", Component: JuboV1Page2, topics: ["소식", "예물"] },
  { id: "v1-page3", title: "설교요약 · 예배안내", Component: JuboV1Page3, topics: ["예배"] },
  { id: "v1-page4", title: "예배시간 · 오시는 길", Component: JuboV1Page4, topics: ["예배"] },
];
