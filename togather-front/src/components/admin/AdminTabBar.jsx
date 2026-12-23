/**
 * 관리자 화면 공통 탭 바(ChurchIntroManage/WorshipManage/MembersManage가 똑같이 들고
 * 있던 마크업을 하나로 뺀 것) — 공개 화면용 `TabBar`(components/common)와 달리
 * sticky/모바일 전용 분기가 없는 단순 버튼 탭이다.
 *
 * 각 항목은 문자열(라벨=key)이거나, 옆에 보조 텍스트/배지를 붙이고 싶으면
 * `{ key, label, meta, badgeCount }` 객체로 준다.
 * - meta: 괄호 안 숫자처럼 항상 보이는 회색 보조 텍스트(예: "(12)")
 * - badgeCount: 0보다 클 때만 보이는 빨간 원형 배지(예: 승인 대기 건수)
 *
 * @param {(string|{key:string, label:string, meta?:string, badgeCount?:number})[]} tabs
 * @param {string} activeTab
 * @param {(tab:string)=>void} onSelect
 */
export default function AdminTabBar({ tabs, activeTab, onSelect }) {
  return (
    <div className="flex overflow-x-auto gap-1 mb-4 md:mb-5 border-b border-grey-2">
      {tabs.map((t) => {
        const tab = typeof t === "string" ? { key: t, label: t } : t;
        return (
          <button
            key={tab.key}
            type="button"
            onClick={() => onSelect(tab.key)}
            className={`px-4 py-3 text-body-5 md:text-body-4 whitespace-nowrap border-b-2 transition-colors font-medium flex items-center ${
              tab.key === activeTab
                ? "border-primary text-primary font-semibold"
                : "border-transparent text-grey-6 hover:text-grey-9"
            }`}
          >
            {tab.label}
            {tab.meta != null && <span className="ml-1.5 text-grey-5">{tab.meta}</span>}
            {tab.badgeCount > 0 && (
              <span className="ml-1.5 inline-flex items-center justify-center min-w-5 h-5 px-1 rounded-full bg-red-500 text-white text-[length:var(--size-11)] font-bold">
                {tab.badgeCount}
              </span>
            )}
          </button>
        );
      })}
    </div>
  );
}
