import JuboV2Page1 from "./JuboV2Page1";
import JuboV2Page2 from "./JuboV2Page2";
import JuboV2Page3 from "./JuboV2Page3";
import JuboV2Page4 from "./JuboV2Page4";
import JuboV2Page5 from "./JuboV2Page5";
import JuboV2Page6 from "./JuboV2Page6";
import JuboV2Page7 from "./JuboV2Page7";
import JuboV2Page8 from "./JuboV2Page8";

// 주보 뷰어(JuboPageSystem)와 PDF 다운로드(Jubo.jsx)가 공유하는 페이지 순서/구성 — version2(8페이지).
// topics: 모바일 TabBar(예배/소식/봉사/예물/후원)와 검색(search.config.js)이 특정 주제로
// 바로 이동할 때 쓰는 공용 키.
export const JUBO_PAGES_V2 = [
  { id: "page1", title: "주보", Component: JuboV2Page1, topics: ["예배"] },
  { id: "page2", title: "예배 안내", Component: JuboV2Page2, topics: ["예배"] },
  { id: "page3", title: "오후·수요예배", Component: JuboV2Page3, topics: ["예배"] },
  { id: "page4", title: "새벽기도·교회소식", Component: JuboV2Page4, topics: ["예배", "소식"] },
  { id: "page5", title: "예물·기도·봉사안내", Component: JuboV2Page5, topics: ["예물", "봉사"] },
  { id: "page6", title: "구역·주차안내", Component: JuboV2Page6, topics: ["소식"] },
  { id: "page7", title: "후원·섬기는분들", Component: JuboV2Page7, topics: ["후원"] },
  { id: "page8", title: "교회 안내", Component: JuboV2Page8, topics: ["예배"] },
];
