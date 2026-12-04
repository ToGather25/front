import { Link } from "react-router";

/** 아이디 찾기 / 비밀번호 찾기 화면 상단 탭 — 로그인 화면의 "아이디/비밀번호 찾기" 링크가
 * 항상 아이디 찾기로만 연결되던 문제를 해결하기 위해 두 화면을 탭으로 오갈 수 있게 한다. */
export default function RecoveryTabs({ active }) {
  const tabCls = (key) =>
    `flex-1 text-center py-3 text-body-4 font-semibold border-b-2 transition-colors ${
      active === key ? "border-blue-7 text-blue-7" : "border-transparent text-grey-5 hover:text-grey-7"
    }`;

  return (
    <div className="flex border-b border-grey-2">
      <Link to="/find-id" className={tabCls("id")}>
        아이디 찾기
      </Link>
      <Link to="/find-password" className={tabCls("password")}>
        비밀번호 찾기
      </Link>
    </div>
  );
}
