import { useState, useEffect } from "react";
import { Link, useSearchParams } from "react-router";
import { useFetch } from "@/hooks/useFetch";
import { searchKeywords } from "@/config/search.config";
import { searchSite, SEARCH_TYPE_LABELS } from "@/services/searchService";
import HighlightText from "@/components/common/HighlightText";
import EmptyState from "@/components/common/EmptyState";
import BubbleLoader from "@/components/common/BubbleLoader";
import NumberedPagination from "@/components/common/NumberedPagination";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import IcoSearch from "@/assets/web-icon/search-grey.svg";

const PAGE_SIZE = 20;

function ResultRow({ item, q }) {
  const isExternal = item.url?.startsWith("http");
  const content = (
    <>
      <div className="min-w-0 flex-1">
        <p className="text-body-4 md:text-body-3 font-bold text-grey-11 truncate">
          <HighlightText text={item.title} query={q} />
        </p>
        {item.snippet && (
          <p className="text-body-6 md:text-body-5 text-grey-6 line-clamp-1 mt-1">{item.snippet}</p>
        )}
      </div>
      <span className="text-body-6 md:text-body-5 text-grey-6 shrink-0">
        {SEARCH_TYPE_LABELS[item.type] ?? item.type}
      </span>
    </>
  );
  const className =
    "flex items-start gap-4 -mx-3 px-3 py-4 rounded-xl hover:bg-bluegrey-1 transition-colors";

  if (!item.url) return <div className={className}>{content}</div>;
  return isExternal ? (
    <a href={item.url} target="_blank" rel="noopener noreferrer" className={className}>
      {content}
    </a>
  ) : (
    <Link to={item.url} className={className}>
      {content}
    </Link>
  );
}

export default function Search() {
  const [searchParams, setSearchParams] = useSearchParams();
  const q = searchParams.get("q") ?? "";
  const results = searchKeywords(q);
  const [inputValue, setInputValue] = useState(q);
  const [page, setPage] = useState(0);

  // 검색어가 바뀌면 이전 검색의 페이지 번호를 그대로 들고 있지 않게 초기화한다.
  useEffect(() => {
    setPage(0);
  }, [q]);

  // 바로가기(results)는 정적 단축키 목록이고, siteResults는 백엔드 통합검색
  // (GET /church/search) 결과다 — 서로 다른 출처라 구분해서 보여준다.
  const trimmed = q.trim();
  const {
    data: sitePage,
    loading: siteLoading,
    error: siteError,
  } = useFetch(
    () => (trimmed ? searchSite(trimmed, { page, size: PAGE_SIZE }) : Promise.resolve(null)),
    [trimmed, page],
    null,
  );
  const siteResults = sitePage?.content ?? [];
  const totalElements = sitePage?.pageInfo?.totalElements ?? 0;

  const handleSearch = (e) => {
    e.preventDefault();
    const value = inputValue.trim();
    setSearchParams(value ? { q: value } : {});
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
          <img src={IcoSearch} className="w-[var(--size-18)] h-[var(--size-18)] shrink-0" alt="" />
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
      ) : siteError ? (
        <EmptyState message="검색 중 오류가 발생했습니다. 잠시 후 다시 시도해 주세요." />
      ) : !siteLoading && results.length === 0 && siteResults.length === 0 ? (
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

          {/* 검색 결과 — 백엔드 통합검색(교회정보/소개/예배시간/공지·양육·선교/행사/갤러리/설교/주보/YouTube) */}
          {siteLoading ? (
            <div className="flex justify-center py-10">
              <BubbleLoader size="sm" />
            </div>
          ) : (
            siteResults.length > 0 && (
              <div>
                <p className="text-body-6 md:text-body-5 text-grey-7 mb-2 font-bold">
                  검색결과 <b className="text-primary">{totalElements}</b>건
                </p>
                <div className="flex flex-col divide-y divide-bluegrey-2">
                  {siteResults.map((item) => (
                    <ResultRow key={item.id} item={item} q={q} />
                  ))}
                </div>
                {totalElements > PAGE_SIZE && (
                  <NumberedPagination
                    total={totalElements}
                    perPage={PAGE_SIZE}
                    current={page + 1}
                    onChange={(p) => setPage(p - 1)}
                  />
                )}
              </div>
            )
          )}
        </div>
      )}
      </div>
    </div>
  );
}
