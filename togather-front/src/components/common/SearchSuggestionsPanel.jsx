import { useRecentSearches } from "@/hooks/useRecentSearches";
import { QUICK_SUGGESTIONS, searchKeywords } from "@/config/search.config";
import HighlightText from "@/components/common/HighlightText";
import IcoSearch from "@/assets/web-icon/search-grey.svg";

/**
 * 검색창 "바로 아래"에 붙는 자동완성 패널(네이버 스타일) — 전체 화면 오버레이가 아니라
 * 호출한 검색창의 드롭다운으로 쓴다. 최근 검색어는 로컬(localStorage)에만 저장한다.
 * @param {{ query: string, onNavigate: (to: string) => void, className?: string }} props
 */
export default function SearchSuggestionsPanel({ query, onNavigate, className = "" }) {
  const { recent, addRecent, removeRecent, clearRecent } = useRecentSearches();
  const filtered = query.trim() ? searchKeywords(query).slice(0, 10) : [];

  function select(label, to) {
    addRecent(label, to);
    onNavigate(to);
  }

  return (
    <div
      className={`bg-white rounded-2xl shadow-2xl border border-bluegrey-3 overflow-hidden ${className}`}
      // 검색창 blur보다 패널 안 클릭이 먼저 처리되도록(입력이 먼저 닫히면 클릭이 무효가 됨)
      onMouseDown={(e) => e.preventDefault()}
    >
      {query.trim() === "" ? (
        <div className="flex flex-col gap-5 p-4">
          {recent.length > 0 && (
            <div>
              <div className="flex items-center justify-between mb-2 px-1">
                <span className="text-[length:var(--size-13)] font-bold text-grey-7">최근 검색어</span>
                <button
                  onClick={clearRecent}
                  className="text-[length:var(--size-12)] text-grey-5 hover:text-grey-8 transition-colors"
                >
                  전체 삭제
                </button>
              </div>
              <div className="flex flex-wrap gap-2">
                {recent.map((r) => (
                  <button
                    key={r.label}
                    onClick={() => select(r.label, r.to)}
                    className="group flex items-center gap-1.5 pl-3 pr-2 py-1.5 rounded-full border border-bluegrey-3 bg-white text-[length:var(--size-14)] text-grey-9 hover:border-blue-5 hover:text-primary hover:bg-blue-1 transition-all"
                  >
                    <svg
                      className="w-3.5 h-3.5 text-grey-5 group-hover:text-primary transition-colors shrink-0"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
                    </svg>
                    {r.label}
                    <span
                      onClick={(e) => {
                        e.stopPropagation();
                        removeRecent(r.label);
                      }}
                      className="w-4 h-4 rounded-full flex items-center justify-center text-grey-4 hover:bg-bluegrey-3 hover:text-grey-8 transition-colors text-base leading-none"
                    >
                      ×
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}

          <div>
            <p className="text-[length:var(--size-13)] font-bold text-grey-7 mb-2 px-1">추천 검색어</p>
            <div className="flex flex-wrap gap-2">
              {QUICK_SUGGESTIONS.map((s) => (
                <button
                  key={s.label}
                  onClick={() => select(s.label, s.to)}
                  className="px-3.5 py-1.5 rounded-full border border-bluegrey-3 bg-bluegrey-1 text-[length:var(--size-14)] font-medium text-grey-8 hover:border-blue-5 hover:text-primary hover:bg-blue-1 transition-all"
                >
                  # {s.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      ) : filtered.length > 0 ? (
        <ul className="divide-y divide-bluegrey-1 max-h-[var(--size-360)] overflow-y-auto">
          {filtered.map((item) => (
            <li key={item.label}>
              <button
                onClick={() => select(item.label, item.to)}
                className="w-full flex items-center gap-3 px-5 py-3.5 bg-white hover:bg-blue-1 transition-colors text-left"
              >
                <img src={IcoSearch} className="w-4 h-4 shrink-0 opacity-40" alt="" />
                <span className="flex-1 text-[length:var(--size-15)] text-grey-10">
                  <HighlightText text={item.label} query={query} />
                </span>
                <span className="text-[length:var(--size-12)] text-grey-5 shrink-0">{item.category}</span>
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <div className="py-8 text-center text-[length:var(--size-14)] text-grey-5">
          <span className="font-semibold text-grey-8">"{query}"</span>에 대한 검색 결과가 없습니다.
        </div>
      )}
    </div>
  );
}
