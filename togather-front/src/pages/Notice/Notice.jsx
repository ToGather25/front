import MemberNameLink from "@/components/common/MemberNameLink";
import { useState, useEffect } from "react";
import { useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getNotices } from "@/services/noticeService";
import PrevNextPagination from "@/components/common/PrevNextPagination";
import NumberedPagination from "@/components/common/NumberedPagination";
import ChurchNewsTabs from "@/components/common/ChurchNewsTabs";
import SearchInput from "@/components/common/SearchInput";
import EmptyState from "@/components/common/EmptyState";
import ArrowLeft from "@/assets/web-icon/arrow-narrow-left.svg";

const TABS = ["전체", "공지", "행사", "소식"];

// 양육·훈련 게시판(Nurture.jsx)의 CATEGORY_COLORS와 같은 방식 — 배경은 옅은 톤(1),
// 글자는 진한 톤(7~8)인 배지.
const TAG_STYLES = {
  공지: "bg-blue-1 text-blue-8",
  행사: "bg-point-1 text-point-8",
  소식: "bg-[#e3f2fd] text-[#1a7bc0]",
};

const PAGE_SIZE = 10;
const FILTER_FETCH_LIMIT = 1000;

function IconPin() {
  return (
    <span className="inline-flex items-center justify-center shrink-0 rounded-[var(--size-5)] w-[var(--size-22)] h-[var(--size-22)] bg-blue-7">
      <svg
        width="12"
        height="12"
        viewBox="0 0 24 24"
        fill="none"
        stroke="white"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <line x1="12" y1="17" x2="12" y2="22" />
        <path d="M5 17h14v-1.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V6h1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4h1v4.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24Z" />
      </svg>
    </span>
  );
}

export default function Notice() {
  const { church } = useChurch();
  const [searchParams, setSearchParams] = useSearchParams();
  const tab = TABS.includes(searchParams.get("boardTab")) ? searchParams.get("boardTab") : TABS[0];
  const [query, setQuery] = useState("");
  const [serverPage, setServerPage] = useState(1);
  const [clientPage, setClientPage] = useState(1);
  const [selected, setSelected] = useState(null);

  const isFiltered = tab !== "전체";
  const hasDeepLinkId = !!searchParams.get("id");
  // 검색어가 있으면(탭과 무관하게 전체에서 찾아야 하므로) 탭 필터와 같은 방식으로
  // 서버 페이지네이션 대신 전체를 받아온다. 글자 하나하나 바뀔 때마다 다시 받아오지
  // 않도록 "검색 중이냐"만 의존성으로 쓴다(검색어 값 자체는 쓰지 않는다).
  const needsFullFetch = isFiltered || hasDeepLinkId || !!query;
  const { data: responseData = { data: [], total: 0 } } = useFetch(
    () =>
      needsFullFetch
        ? getNotices(church.id, { limit: FILTER_FETCH_LIMIT })
        : getNotices(church.id, { page: serverPage, limit: PAGE_SIZE }),
    [church.id, needsFullFetch, serverPage],
    { data: [], total: 0 },
  );
  const { data: notices = [], total: noticesTotal = 0 } = responseData;

  useEffect(() => {
    const id = searchParams.get("id");
    if (id && notices.length > 0) {
      const found = notices.find((n) => String(n.id) === id);
      if (found) setSelected(found);
    }
  }, [notices, searchParams]);

  const filtered = notices
    .filter((n) => {
      const matchesTab = isFiltered ? n.type === tab : true;
      const matchesQuery = query
        ? n.title.toLowerCase().includes(query.toLowerCase()) ||
          n.author?.toLowerCase().includes(query.toLowerCase())
        : true;
      return matchesTab && matchesQuery;
    })
    .sort((a, b) => {
      if (a.featured && !b.featured) return -1;
      if (!a.featured && b.featured) return 1;
      return 0;
    });
  const paged = isFiltered || query
    ? filtered.slice((clientPage - 1) * PAGE_SIZE, clientPage * PAGE_SIZE)
    : filtered;
  function handleTabChange(t) {
    setServerPage(1);
    setClientPage(1);
    setSelected(null);
    // replace: true — 탭 전환은 히스토리에 안 쌓는다(여러 탭을 눌러도 뒤로가기 한 번이면
    // 공지사항 진입 전 화면으로 돌아가게 하기 위함, Church.jsx와 동일한 규칙).
    setSearchParams({ boardTab: t }, { replace: true });
  }

  function formatDate(dateStr) {
    return dateStr?.replace(/-/g, ".");
  }

  return (
    <>
      {/* 헤더 — 모바일은 교회소식 타이틀 + 형제 탭(공지사항/교회행사/갤러리) */}
      <ChurchNewsTabs active="공지사항" />
      <div className="hidden md:flex relative h-[var(--size-150)] bg-blue-9 items-end overflow-hidden mb-8">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
        <div className="relative max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16 pb-8 w-full">
          <h1 className="text-headline-4 font-bold text-white">공지사항</h1>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 pt-6 pb-8 md:px-6 md:pb-12">
        {/* 메인 레이아웃 - (검색+필터) 왼쪽 | 콘텐츠 오른쪽 */}
        <div className="flex flex-col md:flex-row gap-6 md:gap-8 items-start">
          {/* 왼쪽: 검색 + 필터 */}
          <div className="w-full md:w-[var(--size-300)] flex flex-col gap-6">
            {/* 검색 */}
            <SearchInput
              value={query}
              onChange={(e) => {
                const value = e.target.value;
                setQuery(value);
                setClientPage(1);
                // 검색은 탭과 무관하게 전체에서 찾으므로, 메뉴(탭) 쪽도 "전체"로
                // 따라 옮겨서 지금 보이는 목록이 어디서 온 결과인지 알 수 있게 한다.
                if (value && isFiltered) {
                  setSelected(null);
                  setServerPage(1);
                  setSearchParams({ boardTab: "전체" }, { replace: true });
                }
              }}
              placeholder="제목 또는 작성자 검색"
            />

            {/* 모바일 필터 */}
            <div className="flex flex-wrap gap-1.5 md:hidden">
              {TABS.map((t) => (
                <button
                  key={t}
                  onClick={() => handleTabChange(t)}
                  className={`px-3.5 py-1.5 rounded-full text-body-5 font-semibold transition-all ${
                    t === tab ? "bg-primary text-white" : "border border-bluegrey-3 text-grey-8 hover:border-blue-5 hover:text-primary"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {/* 데스크톱 필터 */}
            <div className="hidden md:flex md:flex-col bg-white border border-bluegrey-3 rounded-[var(--size-20)] p-5">
              {TABS.map((t, idx) => (
                <div key={t}>
                  <button
                    onClick={() => handleTabChange(t)}
                    className={`w-full px-4 py-2.5 rounded-xl text-body-3 font-semibold text-left transition-colors ${
                      t === tab ? "bg-primary text-white" : "text-grey-9 hover:text-primary"
                    }`}
                  >
                    {t}
                  </button>
                  {idx !== TABS.length - 1 && <div className="bg-grey-2 mx-4" style={{ height: 'var(--size-0-5)' }} />}
                </div>
              ))}
            </div>
          </div>

          {/* 오른쪽: 콘텐츠 */}
          <div className="flex-1 w-full md:w-auto min-w-0">
              {/* 목록 or 상세 */}
              {selected ? (
                /* 상세 */
                <div>
                  {/* 목록으로 버튼 */}
                  <button
                    onClick={() => {
                      setSelected(null);
                      setSearchParams({ boardTab: tab });
                    }}
                    className="flex items-center gap-3 text-bluegrey-8 hover:text-primary transition-colors text-body-5 md:text-body-4 mb-4 group"
                  >
                    <img src={ArrowLeft} alt="" className="w-4 h-4 md:w-5 md:h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
                    목록으로
                  </button>
                  <div className="border-b border-bluegrey-3 mb-6" />

                  <div className="border border-grey-3 rounded-2xl overflow-hidden">
                    {/* 상세 헤더 */}
                    <div className="border-b border-grey-3 px-4 py-4 md:px-8 md:py-6">
                      <div className="flex items-center gap-2 mb-3">
                        {selected.featured && <IconPin />}
                        <span
                          className={`text-body-6 md:text-body-5 font-semibold px-1.5 py-0.5 rounded-full ${TAG_STYLES[selected.type] ?? TAG_STYLES["공지"]}`}
                        >
                          {selected.type}
                        </span>
                      </div>
                      <h2 className="text-sub-tit-5 md:text-sub-tit-3 font-bold text-grey-11 mb-3">{selected.title}</h2>
                      <div className="flex items-center gap-1 text-body-6 md:text-body-5 text-grey-6">
                        <span><MemberNameLink memberId={selected.authorMemberId} name={selected.author} /></span>
                        <span>|</span>
                        <span>{formatDate(selected.date)}</span>
                      </div>
                    </div>
                    {/* 본문 */}
                    <div className="px-4 py-5 md:px-8 md:py-8 min-h-[var(--size-150)]">
                      <p className="text-body-4 md:text-body-3 text-grey-9 leading-relaxed whitespace-pre-wrap">
                        {selected.body}
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                /* 목록 */
                <>
                  <div className="flex flex-col">
                    <div className="border border-grey-3 rounded-2xl overflow-hidden flex flex-col md:rounded-none md:border-x-0">
                      {/* 테이블 헤더 */}
                      <div className="grid grid-cols-[var(--grid-notice-mobile)] md:grid-cols-[var(--grid-notice-desktop)] bg-grey-1 border-b border-grey-3 px-2 py-2.5 md:px-3 md:py-3 text-body-6 md:text-body-5 font-semibold text-grey-7">
                        <span className="text-center">구분</span>
                        <span className="text-center">제목</span>
                        <span className="hidden md:block text-center">작성자</span>
                        <span className="hidden md:block text-center">날짜</span>
                      </div>

                      {paged.length === 0 ? (
                        <EmptyState message="공지사항이 없습니다." className="border-none rounded-none" />
                      ) : (
                        <div className="flex flex-col">
                          {paged.map((n, i) => {
                            const tagStyle = TAG_STYLES[n.type] ?? TAG_STYLES["공지"];
                            return (
                              <div role="group" tabIndex={0} onKeyDown={(event) => { if(event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault();event.currentTarget.click(); } }}
                                key={n.id}
                                onClick={() => {
                                  setSelected(n);
                                  setSearchParams({ boardTab: tab, id: n.id });
                                }}
                                className={`w-full grid grid-cols-[var(--grid-notice-mobile)] md:grid-cols-[var(--grid-notice-desktop)] items-center px-2 py-3 md:px-3 md:py-4 text-left transition-colors hover:bg-grey-1 ${
                                  i < paged.length - 1 ? "border-b border-grey-3" : ""
                                } ${n.featured ? "bg-blue-1/30" : ""}`}
                              >
                                <span className="flex justify-center">
                                  <span
                                    className={`text-body-6 md:text-body-5 font-semibold px-1.5 md:px-2 py-0.5 rounded-full text-center ${tagStyle}`}
                                  >
                                    {n.type}
                                  </span>
                                </span>
                                <span className="pl-3 md:pl-4 flex items-center gap-2 min-w-0">
                                  {n.featured && <IconPin className="shrink-0 text-primary" />}
                                  <span
                                    className={`truncate text-body-5 md:text-body-3 ${n.featured ? "font-semibold text-grey-11" : "text-grey-10"}`}
                                  >
                                    {n.title}
                                  </span>
                                </span>
                                <span className="hidden md:block text-center text-body-5 text-grey-6">
                                  <MemberNameLink memberId={n.authorMemberId} name={n.author} />
                                </span>
                                <span className="hidden md:block text-center text-body-5 text-grey-6">
                                  {formatDate(n.date)}
                                </span>
                              </div>
                            );
                          })}
                        </div>
                      )}
                    </div>

                    <NumberedPagination
                      total={isFiltered ? filtered.length : noticesTotal}
                      perPage={PAGE_SIZE}
                      current={isFiltered ? clientPage : serverPage}
                      onChange={isFiltered ? setClientPage : setServerPage}
                    />
                  </div>
                </>
              )}
            </div>
          </div>
        </div>
    </>
  );
}
