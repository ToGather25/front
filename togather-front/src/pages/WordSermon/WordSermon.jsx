import { useState, useEffect, useMemo } from "react";
import { useNavigate, useSearchParams, useLocation } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import { WORSHIP_TABS } from "@/constants/navTabCatalog";
import WordTabBar from "@/components/word/WordTabBar";
import WorshipInfo from "@/components/church/WorshipInfo";
import JuboList from "@/pages/JuboList/JuboList";
import MobileWorshipInfo from "./MobileWorshipInfo";
import LiveTab from "./LiveTab";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import { getBroadcastRecentSermons, searchSermons } from "@/services/sermonService";
import EmptyState from "@/components/common/EmptyState";

const ALL_TABS = WORSHIP_TABS;

const PAGE_SIZE = 12;
// YouTube playlistItems는 한 번 호출로 최대 50개까지만 주므로, 검색/페이지네이션은
// 이 안에서 클라이언트 쪽이 담당한다(백엔드가 채널 전체를 훑는 기능 자체가 없음).
const FETCH_LIMIT = 50;

function SermonThumb() {
  return (
    <div
      className="w-full bg-grey-2 flex items-center justify-center overflow-hidden"
      style={{ aspectRatio: "5/4" }}
    >
      <svg
        className="w-12 h-12 text-grey-4 group-hover:text-primary transition-colors"
        fill="currentColor"
        viewBox="0 0 24 24"
      >
        <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
      </svg>
    </div>
  );
}

export default function WordSermon() {
  const navigate = useNavigate();
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const TABS = useNavTabs("예배·방송", ALL_TABS);
  const tabKeys = TABS.map((t) => t.key);
  // 기본 탭은 "라이브 방송"(지금 예배 상태) — 없으면 기존처럼 "예배 목록", 쿼리가
  // 없거나 숨겨진 탭을 가리킬 때의 기본값이다.
  const activeTab = tabKeys.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : (["WORSHIP_LIVE", "WORSHIP_VIDEO"].find((k) => tabKeys.includes(k)) ?? tabKeys[0]);
  // church.nav가 이 프론트가 모르는 code를 내려주면(과거 데이터 등) activeTab이 아래
  // 콘텐츠 분기 중 어느 것과도 안 맞아 화면이 통째로 빈다 — 알려진 code 중 하나로
  // 안전하게 대체한다(탭 버튼 활성 표시 자체는 activeTab 그대로 둔다).
  const knownTabs = ALL_TABS.map((t) => t.code);
  const contentTab = knownTabs.includes(activeTab) ? activeTab : knownTabs[0];

  const { church } = useChurch();
  const [allSermons, setAllSermons] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [query, setQuery] = useState("");
  const [inputVal, setInputVal] = useState("");
  const [page, setPage] = useState(1);
  const [worshipFilter, setWorshipFilter] = useState(location.state?.worshipType ?? "전체");

  const worshipOptions = useMemo(() => {
    const names = [
      ...(church.worshipSchedule?.regular ?? []),
      ...(church.worshipSchedule?.departments ?? []),
    ].map((w) => w.name);
    return Array.from(new Set(names));
  }, [church.worshipSchedule]);

  // 예배 안내 탭의 예배 카드에서 넘어온 경우 — 같은 라우트라 리마운트되지 않으므로
  // state 변화를 직접 감지해 필터를 동기화한다(탭 자체는 URL의 tab 쿼리로 이미 전환됨).
  useEffect(() => {
    if (location.state?.worshipType) {
      setWorshipFilter(location.state.worshipType);
      setPage(1);
    }
  }, [location.state]);

  // 유튜브 영상 제목에는 "1부 예배" 같은 세부 명칭이 안 붙는 경우가 많아 제목만으로는
  // 매칭이 안 되는 경우가 많다 — 관리자 설교 DB(실제 worshipType 필드 보유)에서 해당
  // 예배의 날짜들을 받아와, 같은 날짜의 영상을 그 예배로 간주해 필터링한다.
  const [matchDates, setMatchDates] = useState(new Set());
  useEffect(() => {
    if (worshipFilter === "전체") {
      setMatchDates(new Set());
      return;
    }
    let cancelled = false;
    searchSermons(church.id, { worshipType: worshipFilter, size: 100 })
      .then(({ sermons: list }) => {
        if (cancelled) return;
        setMatchDates(new Set(list.map((s) => s.sermonDate?.replaceAll("-", "."))));
      })
      .catch(() => {
        if (!cancelled) setMatchDates(new Set());
      });
    return () => {
      cancelled = true;
    };
  }, [church.id, worshipFilter]);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError(false);
    getBroadcastRecentSermons(church.id, FETCH_LIMIT)
      .then((list) => {
        if (cancelled) return;
        setAllSermons(list);
        setLoading(false);
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[WordSermon] 설교 목록 조회 실패:", err);
        setError(true);
        setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [church.id]);

  const queriedSermons = useMemo(() => {
    if (!query) return allSermons;
    const q = query.toLowerCase();
    return allSermons.filter((s) => s.title?.toLowerCase().includes(q));
  }, [allSermons, query]);

  const filteredSermons = useMemo(() => {
    if (worshipFilter === "전체") return queriedSermons;
    return queriedSermons.filter(
      (s) => matchDates.has(s.date) || s.title?.includes(worshipFilter),
    );
  }, [queriedSermons, worshipFilter, matchDates]);

  // 유튜브 영상엔 "1부 예배" 같은 세부 명칭이 거의 안 붙고, 매칭은 관리자가 설교 DB에
  // 입력해둔 날짜(matchDates)에 의존하는데 그 입력이 비어 있으면 필터링 결과가 0건이
  // 될 수 있다 — 그 경우 "없다"고 끝내지 않고 안내 문구와 함께 전체 목록을 보여준다.
  const noWorshipMatch = worshipFilter !== "전체" && filteredSermons.length === 0 && queriedSermons.length > 0;
  const sermons = noWorshipMatch ? queriedSermons : filteredSermons;

  const totalPages = Math.max(1, Math.ceil(sermons.length / PAGE_SIZE));
  const pageSermons = sermons.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const handleSearch = (e) => {
    e.preventDefault();
    setQuery(inputVal);
    setPage(1);
  };

  const handleClear = () => {
    setInputVal("");
    setQuery("");
    setPage(1);
  };

  return (
    <div>
      {/* Hero — 모바일은 메인 화면이라 루트 헤더(로고 영역)가 제목을 보여준다 */}
      <div className="hidden md:flex relative h-[var(--size-150)] bg-blue-9 items-end overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
        <div className="relative max-w-[var(--size-1400)] mx-auto px-4 pb-6 md:px-8 md:pb-8 lg:px-16 xl:px-20 w-full">
          <h1 className="text-headline-4 font-bold text-white">예배·방송</h1>
        </div>
      </div>

      <WordTabBar />

      {contentTab === "WORSHIP_LIVE" && <LiveTab />}

      {contentTab === "WORSHIP_VIDEO" && (
        <div className="max-w-[var(--size-1400)] mx-auto px-4 py-5 md:px-8 md:py-10 lg:px-16 xl:px-20">
          {/* 검색바 */}
          <form onSubmit={handleSearch} className="flex gap-2 md:gap-3 mb-6 md:mb-10 max-w-2xl">
            <div className="flex items-center w-full min-w-0 flex-1 h-10 md:h-[var(--size-46)] border border-bluegrey-3 rounded-xl focus-within:border-blue-6 transition-all">
              <img
                src={IcoSearch}
                className="ml-3 md:ml-4 w-3.5 h-3.5 md:w-4 md:h-4 shrink-0"
                alt=""
              />
              <input
                type="text"
                value={inputVal}
                onChange={(e) => setInputVal(e.target.value)}
                placeholder="설교 제목, 날짜 검색"
                className="flex-1 min-w-0 w-0 h-full pl-2 pr-2 bg-transparent text-body-5 md:text-body-3 text-grey-9 placeholder:text-grey-5 outline-none"
              />
              {inputVal && (
                <button
                  type="button"
                  onClick={handleClear}
                  className="shrink-0 mr-2 text-grey-4 hover:text-grey-7 text-base md:text-lg leading-none"
                >
                  ✕
                </button>
              )}
              <span className="w-px h-5 bg-bluegrey-2 shrink-0" />
              <select
                value={worshipFilter}
                onChange={(e) => {
                  setWorshipFilter(e.target.value);
                  setPage(1);
                }}
                className="shrink-0 w-[var(--size-130)] md:w-[var(--size-180)] h-full pl-3 bg-transparent text-body-6 md:text-body-4 text-grey-7 outline-none"
              >
                <option value="전체">전체</option>
                {worshipOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="submit"
              className="hidden md:block h-[var(--size-46)] px-5 bg-blue-7 text-white rounded-xl text-body-3 font-medium hover:bg-blue-8 transition-colors shrink-0"
            >
              검색
            </button>
          </form>

          {/* 로딩 중 — 실제 목록과 같은 레이아웃(모바일: 리스트 / 데스크톱: 카드)으로 스켈레톤을 보여줘야
            로딩이 끝났을 때 카드→리스트로 레이아웃이 튀어 보이지 않는다. */}
          {loading && (
            <>
              <div className="md:hidden flex flex-col mb-6">
                {Array.from({ length: PAGE_SIZE }, (_, i) => (
                  <div
                    key={i}
                    className={`flex items-center gap-3 py-3 animate-pulse ${
                      i < PAGE_SIZE - 1 ? "border-b border-bluegrey-2" : ""
                    }`}
                  >
                    <div className="w-24 h-16 rounded-lg bg-grey-2 shrink-0" />
                    <div className="flex-1 min-w-0 space-y-2">
                      <div className="h-3.5 bg-grey-2 rounded w-4/5" />
                      <div className="h-3 bg-grey-2 rounded w-2/5" />
                    </div>
                  </div>
                ))}
              </div>

              <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 gap-5 mb-10">
                {Array.from({ length: PAGE_SIZE }, (_, i) => (
                  <div
                    key={i}
                    className="rounded-2xl border border-bluegrey-3 overflow-hidden animate-pulse"
                  >
                    <div className="w-full bg-grey-2" style={{ aspectRatio: "16/9" }} />
                    <div className="p-4 space-y-2">
                      <div className="h-4 bg-grey-2 rounded w-4/5" />
                      <div className="h-3 bg-grey-2 rounded w-2/5" />
                    </div>
                  </div>
                ))}
              </div>
            </>
          )}

          {/* 조회 실패 */}
          {!loading && error && (
            <div className="py-24 text-center text-grey-6 text-body-4 md:text-body-2">
              <p className="mb-4">데이터를 불러오지 못했습니다.</p>
            </div>
          )}

          {/* 검색했는데 결과 없음 */}
          {!loading && !error && sermons.length === 0 && query && (
            <EmptyState
              message="검색 결과가 없습니다. 다른 검색어를 입력해 주세요."
              className="min-h-[60vh] border-none"
            />
          )}

          {/* 검색 안 했을 때 (데이터 없는 상태) */}
          {!loading && !error && sermons.length === 0 && !query && (
            <EmptyState message="등록된 설교가 없습니다." className="min-h-[60vh] border-none" />
          )}

          {/* 목록 — 모바일은 한 줄씩 나열하는 리스트, 데스크톱은 그리드 */}
          {!loading && !error && sermons.length > 0 && (
            <>
              {noWorshipMatch && (
                <p className="text-body-5 md:text-body-3 text-grey-6 mb-4">
                  "{worshipFilter}"와(과) 일치하는 영상을 찾지 못해 전체 영상을 보여드려요.
                </p>
              )}
              <div className="md:hidden flex flex-col mb-6">
                {pageSermons.map((s, idx) => (
                  <button
                    key={s.videoId}
                    onClick={() => navigate(`/말씀/설교/${s.videoId}`)}
                    className={`flex items-center gap-3 py-3 text-left ${
                      idx < pageSermons.length - 1 ? "border-b border-bluegrey-2" : ""
                    }`}
                  >
                    <div className="relative w-24 h-16 rounded-lg overflow-hidden bg-grey-2 shrink-0">
                      {s.thumbnailUrl ? (
                        <img src={s.thumbnailUrl} alt="" className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <svg
                            className="w-6 h-6 text-grey-4"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
                          </svg>
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-body-5 font-bold text-grey-11 line-clamp-2 mb-1">
                        {s.title}
                      </p>
                      <p className="text-caption text-grey-6">{s.date}</p>
                    </div>
                    <svg
                      className="w-4 h-4 shrink-0 text-grey-5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="2"
                      viewBox="0 0 24 24"
                    >
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
                    </svg>
                  </button>
                ))}
              </div>

              <div className="hidden md:grid md:grid-cols-3 lg:grid-cols-4 gap-5 mb-10">
                {pageSermons.map((s) => (
                  <button
                    key={s.videoId}
                    onClick={() => navigate(`/말씀/설교/${s.videoId}`)}
                    className="group text-left rounded-2xl overflow-hidden hover:shadow-xl transition-all relative cursor-pointer bg-grey-2 flex flex-col"
                    style={{
                      aspectRatio: "9/7",
                    }}
                  >
                    {/* 배경 이미지 또는 기본 썸네일 */}
                    <div
                      className="absolute inset-0"
                      style={{
                        backgroundImage: s.thumbnailUrl ? `url('${s.thumbnailUrl}')` : undefined,
                        backgroundSize: "cover",
                        backgroundPosition: "center",
                      }}
                    />
                    {!s.thumbnailUrl && (
                      <div className="absolute inset-0 flex items-center justify-center">
                        <SermonThumb />
                      </div>
                    )}

                    {/* 그래디언트 오버레이 */}
                    <div className="absolute inset-0 bg-gradient-to-b from-transparent to-grey-11/60 group-hover:to-grey-11/70 transition-colors" />

                    {/* 콘텐츠 */}
                    <div className="relative z-10 h-full flex flex-col justify-end p-5 pb-6">
                      <h3 className="text-body-2 font-semibold text-white group-hover:text-white/95 transition-colors line-clamp-2 mb-2">
                        <span className="hover-underline inline-block">{s.title}</span>
                      </h3>
                      <div className="flex items-center gap-2 text-body-5 text-white/90">
                        <span>{s.date}</span>
                      </div>
                    </div>
                  </button>
                ))}
              </div>

              {/* 페이지네이션 */}
              <div className="flex items-center justify-center gap-0.5 md:gap-1">
                <PageBtn
                  onClick={() => setPage((p) => Math.max(1, p - 1))}
                  disabled={page === 1}
                  label="‹"
                />
                {Array.from({ length: totalPages }, (_, i) => i + 1).map((p) => (
                  <PageBtn
                    key={p}
                    onClick={() => setPage(p)}
                    active={p === page}
                    label={String(p)}
                  />
                ))}
                <PageBtn
                  onClick={() => setPage((p) => Math.min(totalPages, p + 1))}
                  disabled={page === totalPages}
                  label="›"
                />
              </div>
            </>
          )}
        </div>
      )}

      {contentTab === "WORSHIP_GUIDE" && (
        <>
          <div className="md:hidden">
            <MobileWorshipInfo />
          </div>
          <div className="hidden md:block flex-1 max-w-[var(--size-1400)] mx-auto px-6 py-10 md:px-12 md:py-12 lg:px-18 xl:px-20 w-full">
            <WorshipInfo />
          </div>
        </>
      )}

      {contentTab === "WORSHIP_JUBO" && (
        <div>
          <JuboList hideHeader />
        </div>
      )}
    </div>
  );
}

function PageBtn({ onClick, disabled, active, label }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`w-7 h-7 md:w-9 md:h-9 rounded-lg text-body-5 md:text-body-3 font-medium transition-colors ${
        active
          ? "bg-blue-7 text-white"
          : disabled
            ? "text-grey-4 cursor-not-allowed"
            : "text-grey-8 hover:bg-blue-1 hover:text-blue-7"
      }`}
    >
      {label}
    </button>
  );
}
