import { Link } from "react-router";

// 공지사항/교회행사/갤러리는 교회소식 하위의 형제 메뉴라, 모바일에서는 서로 넘나드는
// 탭을 상단에 둔다(church.config.js nav의 "교회소식" 그룹과 동일한 3개 경로). 셋 다
// RootLayout의 MOBILE_MAIN_TITLES에 등록된 메인 화면이라(RootLayout.jsx 참고) 로고
// 자리에 "교회 소식" 제목 + 메뉴 버튼을 쓰는 루트 헤더를 그대로 쓴다 — 여기서 별도
// 헤더를 만들지 않는다.
const TABS = [
  { label: "공지사항", to: "/공지사항" },
  { label: "교회일정", to: "/교회행사" },
  { label: "갤러리", to: "/갤러리" },
];

export default function ChurchNewsTabs({ active }) {
  return (
    <div className="md:hidden">
      <div className="flex px-5 border-b border-bluegrey-2">
        {TABS.map((t) => (
          <Link
            key={t.label}
            to={t.to}
            // replace: true — 공지사항/교회행사/갤러리는 서로 다른 라우트지만 이 탭 안에서
            // 넘나드는 전환은 히스토리에 쌓지 않는다. 안 그러면 몇 번을 넘나들었든 그
            // 횟수만큼 뒤로가기를 눌러야 교회소식 그룹을 완전히 빠져나갈 수 있다 — 단일
            // 페이지 탭(교회소개 등)에 적용한 규칙과 동일.
            replace
            className={`px-3.5 pb-2 pt-4 text-body-5 md:px-5 md:py-5 md:text-body-2 whitespace-nowrap border-b-2 transition-colors font-medium ${
              t.label === active
                ? "border-blue-8 text-blue-8 font-semibold"
                : "border-transparent text-bluegrey-6 hover:text-bluegrey-10"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
