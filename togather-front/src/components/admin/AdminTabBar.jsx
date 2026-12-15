/**
 * 관리자 화면 공통 탭 바(ChurchIntroManage/WorshipManage가 똑같이 들고 있던 마크업을
 * 하나로 뺀 것) — 공개 화면용 `TabBar`(components/common)와 달리 sticky/모바일 전용
 * 분기가 없는 단순 버튼 탭이다.
 *
 * @param {string[]} tabs
 * @param {string} activeTab
 * @param {(tab:string)=>void} onSelect
 */
export default function AdminTabBar({ tabs, activeTab, onSelect }) {
  return (
    <div className="flex overflow-x-auto gap-1 mb-6 border-b border-grey-2">
      {tabs.map((t) => (
        <button
          key={t}
          type="button"
          onClick={() => onSelect(t)}
          className={`px-4 py-3 text-body-5 md:text-body-4 whitespace-nowrap border-b-2 transition-colors font-medium ${
            t === activeTab
              ? "border-primary text-primary font-semibold"
              : "border-transparent text-grey-6 hover:text-grey-9"
          }`}
        >
          {t}
        </button>
      ))}
    </div>
  );
}
