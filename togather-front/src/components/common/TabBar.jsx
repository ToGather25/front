import { Link } from "react-router";

/**
 * 헤더 바로 아래 오는 화면 탭 바(ChurchNewsTabs/WordTabBar/MobileChurch/MyPage가 거의
 * 똑같은 마크업을 각자 들고 있던 걸 하나로 뺀 것) — 탭 위 여백처럼 공통으로 바꿀 값은
 * 여기 한 곳만 고치면 전부 반영된다.
 *
 * @param {{key:string, label:string, to?:string, replace?:boolean}[]} tabs - `to`가 있으면
 *   라우트 이동(Link), 없으면 `onSelect(key)` 호출(button)로 동작한다.
 * @param {string|((key:string)=>boolean)} activeKey - 현재 탭 key, 또는 커스텀 매칭 함수
 *   (MyPage처럼 "dept" 탭이 없을 때 "info"를 대신 활성 표시해야 하는 경우).
 * @param {(key:string)=>void} [onSelect] - `to` 없는 탭 클릭 시 호출.
 * @param {boolean} [mobileOnly=true] - false면 데스크톱에서도 보인다(WordTabBar).
 * @param {boolean} [sticky=true] - 헤더 아래 고정 여부.
 * @param {string} [borderColor="border-bluegrey-2"]
 * @param {string} [containerClassName] - 넓은 데스크톱 컨테이너가 필요하면(WordTabBar)
 *   지정한다. 없으면 기본 `px-5`로 탭 줄 자체에 바로 적용한다.
 * @param {string} [className]
 */
export default function TabBar({
  tabs,
  activeKey,
  onSelect,
  mobileOnly = true,
  sticky = true,
  borderColor = "border-bluegrey-2",
  containerClassName,
  className = "",
}) {
  const isActive = (key) => (typeof activeKey === "function" ? activeKey(key) : activeKey === key);

  const row = (
    <div
      className={`flex ${containerClassName ? "overflow-x-auto touch-pan-x" : "px-5 overflow-x-auto touch-pan-x"}`}
    >
      {tabs.map((t) => {
        const cls = `px-2.5 pt-4 pb-2 text-body-4 md:px-5 md:py-5 md:text-body-2 whitespace-nowrap border-b-2 transition-colors font-medium focus:outline-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-blue-6 ${
          isActive(t.key)
            ? "border-blue-8 text-blue-8 font-semibold"
            : "border-transparent text-bluegrey-6 hover:text-bluegrey-10"
        }`;
        return t.to ? (
          <Link key={t.key} to={t.to} replace={t.replace} className={cls}>
            {t.label}
          </Link>
        ) : (
          <button key={t.key} type="button" onClick={() => onSelect?.(t.key)} className={cls}>
            {t.label}
          </button>
        );
      })}
    </div>
  );

  return (
    <div
      className={`${mobileOnly ? "md:hidden " : ""}pt-2 border-b ${borderColor} bg-white ${
        // 모바일 루트 헤더(MobileHeader)는 더 이상 떠 있지 않고 평범한 콘텐츠처럼 스크롤과
        // 함께 지나가므로, 모바일에서는 이 탭바도 top-0에 그냥 고정(애니메이션 없음)한다.
        // 데스크톱 헤더는 여전히 sticky+슬라이드 방식이라, md 이상에서만 그 헤더 높이에 맞춰
        // top을 고정하고 transform만 애니메이션한다(top 자체를 transition시키면 sticky 위치
        // 계산과 애니메이션이 간섭해 스크롤 중 탭바가 헤더에서 떨어진 채로 붕 뜨는 프레임이
        // 생긴다 — RootLayout의 DesktopHeader 참고).
        sticky
          ? "sticky top-0 z-40 md:top-[var(--header-height)] md:transition-transform md:duration-300 md:ease-in-out md:translate-y-[calc(var(--header-offset)-var(--header-height))]"
          : ""
      } ${className}`}
    >
      {containerClassName ? <div className={containerClassName}>{row}</div> : row}
    </div>
  );
}
