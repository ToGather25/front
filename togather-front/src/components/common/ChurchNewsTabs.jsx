import { Link } from "react-router";
import MobilePageHeader from "@/components/common/MobilePageHeader";

// 공지사항/교회행사/갤러리는 교회소식 하위의 형제 메뉴라, 모바일에서는 서로 넘나드는
// 탭을 상단에 둔다(church.config.js nav의 "교회소식" 그룹과 동일한 3개 경로).
const TABS = [
  { label: "공지사항", to: "/공지사항" },
  { label: "교회행사", to: "/교회행사" },
  { label: "갤러리", to: "/갤러리" },
];

export default function ChurchNewsTabs({ active }) {
  return (
    <div className="md:hidden">
      <MobilePageHeader title="교회소식" />
      <div className="flex gap-5 px-5 border-b border-bluegrey-2">
        {TABS.map((t) => (
          <Link
            key={t.label}
            to={t.to}
            className={`py-3 text-body-5 border-b-2 -mb-px whitespace-nowrap ${
              t.label === active ? "border-primary text-primary font-bold" : "border-transparent text-grey-6"
            }`}
          >
            {t.label}
          </Link>
        ))}
      </div>
    </div>
  );
}
