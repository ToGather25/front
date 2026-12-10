import { useState } from "react";
import { Link, useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { searchKeywords } from "@/config/search.config";
import { searchAll } from "@/services/searchService";
import HighlightText from "@/components/common/HighlightText";
import EmptyState from "@/components/common/EmptyState";
import BubbleLoader from "@/components/common/BubbleLoader";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import IcoSearch from "@/assets/web-icon/search-grey.svg";

const TYPE_LABELS = { sermon: "예배·방송", event: "교회행사", notice: "공지사항" };

export default function Search() {
  const { church } = useChurch();
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const results = searchKeywords(q);
  const [inputValue, setInputValue] = useState(q);

  // 바로가기(results)는 정적 단축키 목록이고, contentResults는 설교/행사/공지 실제
  // 콘텐츠를 백엔드에서 검색한 결과다 — 서로 다른 출처라 구분해서 보여준다.
  const { data: contentResults, loading: contentLoading } = useFetch(
    () => searchAll(church.id, q),
    [church.id, q],
    [],
  );

  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = inputValue.trim();
    setSearchParams(trimmed ? { q: trimmed } : {});
  };

  return (
    <div>
      {/* 진입 페이지라 모바일은 뒤로가기+제목 헤더를 쓴다 */}
      <MobilePageHeader title="검색" className="md:hidden" />
      <div className="max-w-3xl mx-auto px-4 pb-6 pt-2 md:px-8 md:pt-4 md:pb-10">
      {/* 이 페이지의 헤더(MobilePageHeader)는 고정되지 않고 스크롤에 따라 같이
          지나간다 — 검색창만 sticky로 남기면 헤더 없이 화면 맨 위에 딱 붙어
          버려 어색하므로, 검색창도 그냥 같이 스크롤되게 둔다(고정하지 않음). */}
      <form onSubmit={handleSearch} className="bg-white pb-2 mb-2">
        <label className="w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-bluegrey-2 border border-transparent transition-colors focus-within:border-bluegrey-7">
          <img src={IcoSearch} className="w-[18px] h-[18px] shrink-0" alt="" />
          <input
            type="text"
            value={inputValue}
            onChange={(e) => setInputValue(e.target.value)}
            autoFocus
            placeholder="예배, 주보, 성경, 오시는 길…"
            className="flex-1 min-w-0 bg-transparent outline-none text-body-4 text-grey-10 placeholder:text-grey-5"
          />
        </label>
      </form>

      {q.trim() === "" ? (
        <EmptyState message="검색어를 입력해 주세요." />
      ) : !contentLoading && results.length === 0 && contentResults.length === 0 ? (
        <EmptyState message={`'${q}'에 대한 검색 결과가 없습니다.`} />
      ) : (
        <div className="flex flex-col gap-8 px-4">
          {/* 바로가기 — 정적 단축키 목록(기능 이름으로 매칭) */}
          {results.length > 0 && (
            <div>
              <p className="text-body-6 md:text-body-5 text-grey-7 mb-2 font-bold">
                바로가기 <b className="text-primary">{results.length}</b>건
              </p>
              <div className="flex flex-col divide-y divide-bluegrey-2">
                {results.map((item) => (
                  <Link
                    key={item.label}
                    to={item.to}
                    className="flex items-center gap-4 -mx-3 px-3 py-4 rounded-xl hover:bg-bluegrey-1 transition-colors"
                  >
                    <span className="flex-1 text-body-4 md:text-body-3 font-bold text-grey-11">
                      <HighlightText text={item.label} query={q} />
                    </span>
                    <span className="text-body-6 md:text-body-5 text-grey-6 shrink-0">{item.category}</span>
                  </Link>
                ))}
              </div>
            </div>
          )}

          {/* 검색 결과 — 설교/행사/공지 실제 콘텐츠(백엔드 검색) */}
          {contentLoading ? (
            <div className="flex justify-center py-10">
              <BubbleLoader size="sm" />
            </div>
          ) : (
            contentResults.length > 0 && (
              <div>
                <p className="text-body-6 md:text-body-5 text-grey-7 mb-2 font-bold">
                  검색결과 <b className="text-primary">{contentResults.length}</b>건
                </p>
                <div className="flex flex-col divide-y divide-bluegrey-2">
                  {contentResults.map((item, i) => (
                    <Link
                      key={`${item.type}-${item.to}-${i}`}
                      to={item.to}
                      className="flex items-start gap-4 -mx-3 px-3 py-4 rounded-xl hover:bg-bluegrey-1 transition-colors"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="text-body-4 md:text-body-3 font-bold text-grey-11 truncate">
                          <HighlightText text={item.title} query={q} />
                        </p>
                        {item.snippet && (
                          <p className="text-body-6 md:text-body-5 text-grey-6 line-clamp-1 mt-1">
                            {item.snippet}
                          </p>
                        )}
                      </div>
                      <span className="text-body-6 md:text-body-5 text-grey-6 shrink-0">
                        {TYPE_LABELS[item.type] ?? item.type}
                      </span>
                    </Link>
                  ))}
                </div>
              </div>
            )
          )}
        </div>
      )}
      </div>
    </div>
  );
}
