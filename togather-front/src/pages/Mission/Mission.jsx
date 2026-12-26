import MemberNameLink from "@/components/common/MemberNameLink";
import { useState, useMemo } from "react";
import { Link, useSearchParams } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import { MISSION_TABS } from "@/constants/navTabCatalog";
import { getNotices } from "@/services/noticeService";
import { formatKoreanDate } from "@/utils/date";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import TabBar from "@/components/common/TabBar";
import NumberedPagination from "@/components/common/NumberedPagination";
import EmptyState from "@/components/common/EmptyState";

const ALL_TABS = MISSION_TABS;
const REPORT_PAGE_SIZE = 10;

/** 보고 작성자(author) 이름이 이 선교사 이름과 같은 사람을 가리키는지 느슨하게 비교한다 —
 * 지금 공지(notice/MISSION_NEWS) 도메인에는 선교사 ID로 연결하는 전용 필드가 없어서,
 * 이미 있는 STAFF 데이터와 이름으로 매칭하는 임시방편이다(docs/backend-requests.md에
 * 전용 필드 추가 요청해둠) — 이름 표기가 완전히 같지 않으면 못 찾을 수 있다. */
function isSameMissionary(missionaryName, authorName) {
  if (!authorName || !missionaryName) return false;
  return (
    missionaryName === authorName ||
    missionaryName.includes(authorName) ||
    authorName.includes(missionaryName)
  );
}

/** 선교 보고에 첨부된 사진(여러 장 가능)을 가로 스크롤 썸네일로 보여준다. */
function ReportMedia({ news, className = "" }) {
  const images = news.imageUrls ?? [];
  if (images.length === 0) return null;
  return (
    <div className={`flex gap-2 overflow-x-auto ${className}`}>
      {images.map((url) => (
        <img key={url} src={url} alt="" className="w-28 h-28 shrink-0 rounded-xl object-cover" />
      ))}
    </div>
  );
}

function NewsThumbIcon({ className = "w-8 h-8 md:w-14 md:h-14 text-bluegrey-4" }) {
  return (
    <svg className={className} fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={1.5}
        d="M3.055 11H5a2 2 0 012 2v1a2 2 0 002 2 2 2 0 012 2v2.945M8 3.935V5.5A2.5 2.5 0 0010.5 8h.5a2 2 0 012 2 2 2 0 104 0 2 2 0 012-2h1.064M15 20.488V18a2 2 0 012-2h3.064M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
      />
    </svg>
  );
}

export default function Mission() {
  const { church } = useChurch();
  const EVANGELISM_INFO = church.evangelism;
  const MISSION_CONTENT = church.missions;
  // 선교지 소식 — 공지 도메인의 boardType=MISSION_NEWS를 쓴다. 교회소개 missionNews
  // 목업에 있던 location/missionary 필드는 공지 도메인에 없어 title/author/date/body로 보여준다.
  const { data: missionNewsResponse = { data: [] } } = useFetch(
    () => getNotices(church.id, { boardType: "MISSION_NEWS", limit: 50 }),
    [church.id],
    { data: [] },
  );

  const missionaries = useMemo(() => church.staff?.missionaries ?? [], [church.staff]);

  // 카드 목록은 선교지 소식(notice)이 아니라 "섬기는 사람들 > 파송 선교사" 목록을
  // 기준으로 만든다 — 그래야 선교사 수와 카드 수가 항상 같다. 보고가 아직 없는
  // 선교사도 카드는 뜨고(총 0건), 매칭되는 보고가 있으면 그 선교사 카드에 붙는다.
  const missionaryGroups = useMemo(() => {
    const allNews = missionNewsResponse.data ?? [];
    return missionaries
      .map((m) => ({
        author: m.name,
        authorMemberId:m.memberId,
        key:m.memberId || m.name,
        missionField: m.location ?? null,
        reportImage: m.reportImage ?? null,
        reports: allNews
          .filter((news) => news.authorMemberId ? news.authorMemberId === m.memberId : isSameMissionary(m.name, news.author))
          .sort((a, b) => (b.date ?? "").localeCompare(a.date ?? "")),
      }))
      .sort((a, b) => (b.reports[0]?.date ?? "").localeCompare(a.reports[0]?.date ?? ""));
  }, [missionNewsResponse, missionaries]);

  const [searchParams, setSearchParams] = useSearchParams();
  const TABS = useNavTabs("전도·선교", ALL_TABS);
  const tabKeys = TABS.map((t) => t.key);
  const activeTab = tabKeys.includes(searchParams.get("tab")) ? searchParams.get("tab") : tabKeys[0];
  // church.nav가 이 프론트가 모르는 code를 내려주면(과거 데이터 등) activeTab이 아래
  // 콘텐츠 분기 중 어느 것과도 안 맞아 화면이 통째로 빈다 — 알려진 code 중 하나로
  // 안전하게 대체한다(탭 버튼 활성 표시 자체는 activeTab 그대로 둔다).
  const knownTabs = ALL_TABS.map((t) => t.code);
  const contentTab = knownTabs.includes(activeTab) ? activeTab : knownTabs[0];
  const [selectedMissionary, setSelectedMissionary] = useState(null);
  const [selectedNews, setSelectedNews] = useState(null);
  const [missionType, setMissionType] = useState("국내");
  const [reportPage, setReportPage] = useState(1);

  function openMissionary(author) {
    setSelectedMissionary(author);
    setReportPage(1);
  }

  const activeMissionaryGroup =
    missionaryGroups.find((g) => g.key === selectedMissionary) ?? null;
  const pagedReports = (activeMissionaryGroup?.reports ?? []).slice(
    (reportPage - 1) * REPORT_PAGE_SIZE,
    reportPage * REPORT_PAGE_SIZE,
  );

  return (
    <div>
      {/* 선교 보고 상세 — 모바일은 팝업이 아니라 전체화면 새 화면으로 띄운다 */}
      {selectedNews && (
        <div className="md:hidden fixed inset-0 z-[70] bg-white flex flex-col">
          <MobilePageHeader title={selectedNews.title} onBack={() => setSelectedNews(null)} />
          <div className="flex-1 overflow-y-auto px-5 py-5 flex flex-col gap-4">
            <ReportMedia news={selectedNews} className="max-h-72 shrink-0" />
            <div className="flex items-center justify-between gap-4">
              <p className="text-body-4 font-semibold text-grey-11"><MemberNameLink memberId={selectedNews.authorMemberId} name={selectedNews.author} /></p>
              <span className="text-body-5 text-grey-5">{selectedNews.date}</span>
            </div>
            <p className="text-body-4 text-grey-7 leading-relaxed whitespace-pre-line">
              {selectedNews.body}
            </p>
          </div>
        </div>
      )}

      {/* Hero Banner — 모바일은 흰 배경 + 제목만 */}
      <MobilePageHeader title="전도·선교" className="md:hidden" />
      <div className="hidden md:flex relative h-[var(--size-150)] bg-blue-9 items-end overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
        <div className="relative max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16 pb-8 w-full flex items-end justify-between gap-4">
          <h1 className="text-headline-4 font-bold text-white">전도·선교</h1>
          {contentTab === "MISSION_INTRO" && (
            <Link
              to="/갤러리?community=전도회"
              className="flex items-center gap-2 px-5 py-2.5 rounded-full bg-white/20 hover:bg-white/30 text-white text-body-4 font-medium transition-colors border border-white/30 backdrop-blur-sm"
            >
              <svg
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <rect x="3" y="3" width="18" height="18" rx="2" ry="2" />
                <circle cx="8.5" cy="8.5" r="1.5" />
                <polyline points="21 15 16 10 5 21" />
              </svg>
              전도회 사진 보러가기
            </Link>
          )}
        </div>
      </div>

      <TabBar
        tabs={TABS}
        activeKey={activeTab}
        onSelect={(tab) => setSearchParams({ tab }, { replace: true })}
        mobileOnly={false}
        borderColor="border-bluegrey-3"
        containerClassName="max-w-[var(--size-1400)] mx-auto px-4 md:px-8 lg:px-12 xl:px-16"
      />

      {/* Content */}
      <div className="max-w-[var(--size-1400)] mx-auto px-4 pt-8 pb-15 md:px-8 md:pt-10 md:pb-25 lg:px-12 xl:px-16">
        {/* 전도회 소개 */}
        {contentTab === "MISSION_INTRO" && (
          <div>
            {EVANGELISM_INFO?.description && (
              <>
                <h2 className="hidden md:block text-sub-tit-3 font-bold text-grey-11 mb-2">
                  전도회 소개
                </h2>
                <p className="hidden md:block text-body-3 text-grey-7 mb-8 whitespace-pre-line">
                  {EVANGELISM_INFO.description}
                </p>
              </>
            )}

            {(EVANGELISM_INFO?.leader?.name || EVANGELISM_INFO?.schedule) && (
              <div className="grid grid-cols-2 gap-3 mb-8 md:gap-4 md:mb-10 max-w-2xl">
                {EVANGELISM_INFO.leader?.name && (
                  <div className="border border-bluegrey-3 rounded-2xl p-3 flex flex-col items-center text-center gap-2 md:p-5 md:flex-row md:items-start md:text-left md:gap-3">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-blue-1 flex items-center justify-center shrink-0">
                      <svg
                        className="w-4.5 h-4.5 md:w-5 md:h-5 text-blue-7"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path d="M10 9a3 3 0 100-6 3 3 0 000 6zm-7 9a7 7 0 1114 0H3z" />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-body-5 text-grey-5 mb-0.5">회장</p>
                      <p className="text-body-5 md:text-body-4 font-semibold text-grey-11">
                        <MemberNameLink memberId={EVANGELISM_INFO.leader.memberId} name={EVANGELISM_INFO.leader.name} />
                      </p>
                      {EVANGELISM_INFO.leader.tel && (
                        <p className="text-body-5 text-grey-6">{EVANGELISM_INFO.leader.tel}</p>
                      )}
                    </div>
                  </div>
                )}
                {EVANGELISM_INFO.schedule && (
                  <div className="border border-bluegrey-3 rounded-2xl p-3 flex flex-col items-center text-center gap-2 md:p-5 md:flex-row md:items-start md:text-left md:gap-3">
                    <div className="w-9 h-9 md:w-10 md:h-10 rounded-full bg-blue-1 flex items-center justify-center shrink-0">
                      <svg
                        className="w-4.5 h-4.5 md:w-5 md:h-5 text-blue-7"
                        fill="currentColor"
                        viewBox="0 0 20 20"
                      >
                        <path
                          fillRule="evenodd"
                          d="M6 2a1 1 0 00-1 1v1H4a2 2 0 00-2 2v10a2 2 0 002 2h12a2 2 0 002-2V6a2 2 0 00-2-2h-1V3a1 1 0 10-2 0v1H7V3a1 1 0 00-1-1zm0 5a1 1 0 000 2h8a1 1 0 100-2H6z"
                          clipRule="evenodd"
                        />
                      </svg>
                    </div>
                    <div className="min-w-0">
                      <p className="text-body-5 text-grey-5 mb-0.5">정기 일정</p>
                      <p className="text-body-5 md:text-body-4 font-semibold text-grey-11">
                        {EVANGELISM_INFO.schedule}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}

            {EVANGELISM_INFO?.activities?.length > 0 ? (
              <>
                <h3 className="text-body-4 md:text-sub-tit-5 font-semibold text-grey-10 mb-3 md:mb-4">
                  주요 사역
                </h3>
                <div className="grid grid-cols-2 gap-3 md:grid-cols-2 md:gap-4">
                  {EVANGELISM_INFO.activities.map(({ name, schedule, location }) => (
                    <div
                      key={name}
                      className="border border-bluegrey-3 rounded-2xl p-4 flex flex-col items-center text-center gap-2 md:p-6 md:flex-row md:items-start md:text-left md:gap-6"
                    >
                      <div className="w-10 h-10 rounded-full bg-blue-1 flex items-center justify-center shrink-0">
                        <svg
                          className="w-5 h-5 text-blue-7"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M11 5.882V19.24a1.76 1.76 0 01-3.417.592l-2.147-6.15M18 13a3 3 0 100-6M5.436 13.683A4.001 4.001 0 017 6h1.832c4.1 0 7.625-1.234 9.168-3v14c-1.543-1.766-5.067-3-9.168-3H7a3.988 3.988 0 01-1.564-.317z"
                          />
                        </svg>
                      </div>
                      <div className="w-full min-w-0 md:flex-1">
                        <p className="text-body-5 md:text-body-3 font-semibold text-grey-11 mb-1 line-clamp-2">
                          {name}
                        </p>
                        {schedule && <p className="text-body-5 text-grey-6">{schedule}</p>}
                        {location && <p className="text-body-5 text-grey-7 mt-0.5">{location}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <EmptyState message="등록된 사역 정보가 없습니다." />
            )}
          </div>
        )}

        {/* 국내외 사역 */}
        {contentTab === "MISSION_DOMESTIC" && (
          <div>
            <div className="md:hidden grid grid-cols-2 bg-bluegrey-1 rounded-lg p-1 mb-6">
              {["국내", "해외"].map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => setMissionType(type)}
                  className={`h-9 rounded-md text-body-5 ${
                    type === missionType
                      ? "bg-white text-primary font-bold shadow-sm"
                      : "text-grey-6"
                  }`}
                >
                  {type}선교
                </button>
              ))}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
              {["국내", "해외"].map((type) => {
                const content = MISSION_CONTENT?.[type];
                const isEmptyType = !(content?.items?.length > 0);
                // 모바일은 토글로 한쪽만 보여주는 구조라 비워도 숨길 자리가 없다(선택하면
                // 빈 상태 문구라도 보여줘야 함) — 그래서 웹(md 이상)에서만 완전히 숨긴다.
                const visibilityClass = isEmptyType
                  ? type === missionType
                    ? "md:hidden"
                    : "hidden"
                  : type === missionType
                    ? ""
                    : "hidden md:block";
                return (
                  <div key={type} className={visibilityClass}>
                    {content?.title && (
                      <div className="hidden md:flex items-center gap-3 mb-6">
                        <div className="w-1 h-6 bg-primary rounded-sm" />
                        <h2 className="text-sub-tit-3 font-bold text-grey-11">{content.title}</h2>
                      </div>
                    )}

                    {content?.description && (
                      <p className="hidden md:block text-body-3 text-grey-7 mb-6">
                        {content.description}
                      </p>
                    )}

                    {content?.items?.length > 0 ? (
                      <div className="grid grid-cols-2 gap-3 md:gap-4">
                        {content.items.map(({ name, schedule, location }) => (
                          <div
                            key={name}
                            className="border border-bluegrey-3 rounded-2xl p-4 md:p-6 flex flex-col items-center text-center gap-3 md:flex-row md:items-start md:text-left md:gap-6"
                          >
                            <div className="w-10 h-10 rounded-full bg-blue-1 flex items-center justify-center shrink-0">
                              <svg
                                className="w-5 h-5 text-blue-7"
                                fill="none"
                                stroke="currentColor"
                                viewBox="0 0 24 24"
                              >
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z"
                                />
                                <path
                                  strokeLinecap="round"
                                  strokeLinejoin="round"
                                  strokeWidth={2}
                                  d="M15 11a3 3 0 11-6 0 3 3 0 016 0z"
                                />
                              </svg>
                            </div>
                            <div className="w-full min-w-0 md:flex-1">
                              <p className="text-body-4 font-semibold text-grey-11 mb-1 line-clamp-2">
                                {name}
                              </p>
                              {schedule && <p className="text-body-5 text-grey-6">{schedule}</p>}
                              {location && (
                                <p className="text-body-5 text-grey-7 mt-0.5">{location}</p>
                              )}
                            </div>
                          </div>
                        ))}
                      </div>
                    ) : (
                      <EmptyState message={`등록된 ${type} 선교 정보가 없습니다.`} />
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* 선교지 소식 — 선교사 1명이 보통 1년에 한 번씩 여러 번 사역보고를 올리므로,
            선교사별로 묶어서 보여준다(선교사 목록 → 그 선교사의 보고 목록 → 보고 상세). */}
        {contentTab === "MISSION_NEWS" && (
          <div>
            {!selectedMissionary ? (
              <>
                <h2 className="hidden md:block text-sub-tit-3 font-bold text-grey-11 mb-2">
                  선교지 소식
                </h2>
                <p className="hidden md:block text-body-3 text-grey-7 mb-8">
                  현지에서 전해오는 생생한 선교 소식을 전합니다.
                </p>

                {missionaryGroups.length > 0 ? (
                  <div className="grid grid-cols-2 gap-3 md:grid-cols-2 md:gap-6 lg:grid-cols-3">
                    {missionaryGroups.map((group) => (
                      <div
                        key={group.key}
                        onClick={() => openMissionary(group.key)}
                        className="border border-bluegrey-3 rounded-2xl overflow-hidden hover:shadow-md transition-shadow cursor-pointer"
                      >
                        <div className="h-28 md:h-56 bg-bluegrey-1 flex items-center justify-center overflow-hidden">
                          {group.reportImage ? (
                            <img
                              src={group.reportImage}
                              alt={group.author}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <NewsThumbIcon />
                          )}
                        </div>
                        <div className="p-3 md:p-5">
                          <div className="flex items-center justify-between gap-2">
                            <p className="text-body-5 md:text-body-3 font-semibold text-grey-11 line-clamp-2">
                              <MemberNameLink memberId={group.authorMemberId} name={group.author} />
                            </p>
                            {group.missionField && (
                              <span className="shrink-0 inline-block px-2.5 py-0.5 bg-blue-1 text-blue-7 text-body-6 font-semibold rounded-full">
                                {group.missionField}
                              </span>
                            )}
                          </div>
                          <div className="flex items-center justify-between gap-2 mt-2">
                            <span className="text-body-5 text-grey-6 truncate">
                              {group.reports[0]?.title}
                            </span>
                            <span className="shrink-0 text-body-5 text-grey-5">
                              총 {group.reports.length}건
                            </span>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <EmptyState message="등록된 파송 선교사가 없습니다." />
                )}
              </>
            ) : selectedNews ? (
              /* 보고 상세 — 데스크톱은 팝업이 아니라 공지사항과 같은 인라인 화면으로 띄운다
                 (모바일은 위쪽의 전체화면 오버레이가 담당하므로 여기선 데스크톱에만 보인다). */
              <div className="hidden md:block">
                <button
                  onClick={() => setSelectedNews(null)}
                  className="flex items-center gap-3 text-bluegrey-8 hover:text-primary transition-colors text-body-4 mb-4 group"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  목록으로
                </button>

                <div className="border border-grey-3 rounded-2xl overflow-hidden">
                  <div className="border-b border-grey-3 px-8 py-6">
                    <h2 className="text-sub-tit-3 font-bold text-grey-11 mb-3">
                      {selectedNews.title}
                    </h2>
                    <div className="flex items-center gap-1 text-body-5 text-grey-6">
                      <span><MemberNameLink memberId={selectedNews.authorMemberId} name={selectedNews.author} /></span>
                      <span>|</span>
                      <span>{formatKoreanDate(selectedNews.date)}</span>
                    </div>
                  </div>
                  <div className="px-8 py-8 min-h-[var(--size-150)] flex flex-col gap-5">
                    <ReportMedia news={selectedNews} className="max-h-96" />
                    <p className="text-body-3 text-grey-9 leading-relaxed whitespace-pre-wrap">
                      {selectedNews.body}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              <div>
                <button
                  onClick={() => setSelectedMissionary(null)}
                  className="flex items-center gap-3 text-bluegrey-8 hover:text-primary transition-colors text-body-4 mb-4 group"
                >
                  <svg
                    className="w-4 h-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                  </svg>
                  목록으로
                </button>
                <div className="flex items-center gap-2 mb-3">
                  <h2 className="text-sub-tit-3 font-bold text-grey-11">
                    <MemberNameLink memberId={activeMissionaryGroup?.authorMemberId} name={activeMissionaryGroup?.author} />
                  </h2>
                  {activeMissionaryGroup?.missionField && (
                    <span className="inline-block px-2 py-0.5 bg-blue-1 text-blue-7 text-body-5 font-semibold rounded-full">
                      {activeMissionaryGroup.missionField}
                    </span>
                  )}
                </div>

                {/* 공지사항/스마트주보 목록과 같은 "양옆 뚫린" 표 디자인 */}
                <div className="border border-grey-3 rounded-2xl overflow-hidden mb-8 md:rounded-none md:border-x-0">
                  <div className="grid grid-cols-[var(--grid-mission-mobile)] md:grid-cols-[var(--grid-mission-desktop)] bg-grey-1 border-b border-grey-3 py-2.5 md:py-4 text-body-6 md:text-body-5 font-semibold text-grey-7">
                    <span className="text-center">번호</span>
                    <span className="text-center">제목</span>
                    <span className="text-center">보고일</span>
                  </div>
                  {pagedReports.length === 0 ? (
                    <div className="py-12 text-center text-body-5 text-grey-5">
                      등록된 선교 보고가 없습니다.
                    </div>
                  ) : (
                    pagedReports.map((news, i) => (
                      <button
                        key={news.id}
                        type="button"
                        onClick={() => setSelectedNews(news)}
                        className="w-full grid grid-cols-[var(--grid-mission-mobile)] md:grid-cols-[var(--grid-mission-desktop)] items-center border-b border-grey-3 last:border-b-0 hover:bg-bluegrey-2 transition-colors text-left"
                      >
                        <span className="text-center text-body-6 md:text-body-4 text-grey-6">
                          {activeMissionaryGroup.reports.length -
                            ((reportPage - 1) * REPORT_PAGE_SIZE + i)}
                        </span>
                        <span className="px-2 py-3 md:px-4 md:py-5 min-w-0 truncate text-center text-body-5 md:text-body-3 font-medium text-grey-10">
                          {news.title}
                        </span>
                        <span className="text-center text-body-6 md:text-body-5 leading-tight text-grey-6">
                          {formatKoreanDate(news.date)}
                        </span>
                      </button>
                    ))
                  )}
                </div>

                <NumberedPagination
                  total={activeMissionaryGroup?.reports.length ?? 0}
                  perPage={REPORT_PAGE_SIZE}
                  current={reportPage}
                  onChange={setReportPage}
                />
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
