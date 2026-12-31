import MemberNameLink from "@/components/common/MemberNameLink";
import { useState, useEffect } from "react";
import { Link, useSearchParams, useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { useNavTabs } from "@/hooks/useEnabledTabs";
import { NURTURE_TABS } from "@/constants/navTabCatalog";
import { getNotices } from "@/services/noticeService";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import TabBar from "@/components/common/TabBar";
import EmptyState from "@/components/common/EmptyState";
import SearchInput from "@/components/common/SearchInput";
import ArrowLeft from "@/assets/web-icon/arrow-narrow-left.svg";

const ALL_TABS = NURTURE_TABS;

// 교회별로 관리자 설정(church.profile.devotionUrl)에서 바꿀 수 있다 — 안 바꾸면
// 이 기본값(QT Land)을 그대로 쓴다.
const DEFAULT_QT_URL = "https://www.qtland.com/quiet/quiet.php?cate=A";

const BOARD_PAGE_SIZE = 10;

const CATEGORY_COLORS = {
  공지: "bg-blue-1 text-blue-7",
  후기: "bg-point-1 text-point-7",
  나눔: "bg-grey-2 text-grey-8",
};

export default function Nurture() {
  const [searchParams, setSearchParams] = useSearchParams();
  const navigate = useNavigate();
  const { church } = useChurch();

  const TABS = useNavTabs("양육·훈련", ALL_TABS);
  const tabKeys = TABS.map((t) => t.key);

  const activeTab = tabKeys.includes(searchParams.get("tab"))
    ? searchParams.get("tab")
    : (tabKeys.includes("NURTURE_BIBLE") ? "NURTURE_BIBLE" : tabKeys[0]);
  // church.nav가 이 프론트가 모르는 code를 내려주면(과거 데이터 등) activeTab이 아래
  // 콘텐츠 분기 중 어느 것과도 안 맞아 화면이 통째로 빈다 — 알려진 code 중 하나로
  // 안전하게 대체한다(탭 버튼 활성 표시 자체는 activeTab 그대로 둔다).
  const knownTabs = ALL_TABS.map((t) => t.code);
  const contentTab = knownTabs.includes(activeTab) ? activeTab : knownTabs[0];

  // "성경읽기/쓰기" 탭은 이 페이지 안에 전용 모바일 화면이 없다 — 모바일에서는 실제
  // 모바일 화면(MobileBible)을 가진 /말씀/읽기로 바로 보낸다.
  useEffect(() => {
    if (contentTab === "NURTURE_BIBLE" && window.innerWidth < 768) {
      void navigate("/말씀/읽기", { replace: true });
    }
  }, [contentTab, navigate]);

  const qtUrl = church.profile?.devotionUrl || DEFAULT_QT_URL;
  const ZONES = church.districtMeetings ?? [];
  const NURTURE_PROGRAMS = church.nurturePrograms ?? [];
  const DISCIPLE_TRAINING = church.discipleTraining?.courses ?? [];
  const DISCIPLE_TRAINING_INFO = church.discipleTraining?.info ?? [];
  const DISCIPLE_TRAINING_NOTE = church.discipleTraining?.note ?? "";
  const [boardPage, setBoardPage] = useState(1);
  const [boardQuery, setBoardQuery] = useState("");
  const [selectedPost, setSelectedPost] = useState(null);

  // 양육·훈련 게시판 — 공지 도메인의 boardType=NURTURE를 그대로 쓴다(공지/후기/나눔은
  // notice의 type 필드, 이 화면에서는 "분류"로 부른다).
  const { data: boardResponse = { data: [] } } = useFetch(
    () => getNotices(church.id, { boardType: "NURTURE", limit: 100 }),
    [church.id],
    { data: [] },
  );
  const BOARD_POSTS = (boardResponse.data ?? []).map((n) => ({
    id: n.id,
    category: n.type,
    title: n.title,
    author: n.author,
    date: n.date,
    body: n.body,
  }));

  const filteredBoardPosts = BOARD_POSTS.filter(
    (post) => !boardQuery || post.title.toLowerCase().includes(boardQuery.toLowerCase()),
  );
  const boardTotalPages = Math.max(1, Math.ceil(filteredBoardPosts.length / BOARD_PAGE_SIZE));
  const boardPosts = filteredBoardPosts.slice(
    (boardPage - 1) * BOARD_PAGE_SIZE,
    boardPage * BOARD_PAGE_SIZE,
  );

  return (
    <div>
      {/* Hero Banner — 모바일은 흰 배경 + 제목만 */}
      <MobilePageHeader title="양육·훈련" className="md:hidden" />
      <div className="hidden md:flex relative h-[var(--size-150)] bg-blue-9 items-end overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
        <div className="relative max-w-[var(--size-1400)] mx-auto px-8 lg:px-16 xl:px-20 pb-8 w-full">
          <h1 className="text-headline-4 font-bold text-white">양육·훈련</h1>
        </div>
      </div>

      <TabBar
        tabs={TABS}
        activeKey={activeTab}
        onSelect={(tab) => setSearchParams({ tab }, { replace: true })}
        mobileOnly={false}
        borderColor="border-bluegrey-3"
        containerClassName="max-w-[var(--size-1400)] mx-auto px-4 md:px-8 lg:px-16 xl:px-20"
      />

      {/* Content */}
      <div className="max-w-[var(--size-1400)] mx-auto px-4 pt-8 pb-15 md:px-8 md:pt-10 md:pb-25 lg:px-16 xl:px-20">
        {/* 구역모임 */}
        {contentTab === "NURTURE_DISTRICT" && (
          <div>
            <div className="hidden md:block mb-8">
              <h2 className="text-sub-tit-2 font-bold text-grey-11 mb-2">구역모임</h2>
              <p className="text-body-2 text-grey-7">
                지역별로 모여 말씀을 나누고 서로를 섬기는 구역 공동체입니다.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
              {ZONES.map((zone) => (
                <div
                  key={zone.name}
                  className="border border-bluegrey-2 shadow-[var(--shadow-card-sm)] rounded-2xl p-4 md:p-6 bg-white"
                >
                  <h3 className="text-body-3 md:text-sub-tit-5 font-bold text-grey-11 mb-3 md:mb-4">
                    {zone.name}
                  </h3>
                  <dl className="space-y-2 md:space-y-3 text-body-5 md:text-body-4">
                    {zone.leader && (
                      <div className="flex gap-3">
                        <dt className="text-grey-5 font-medium w-10 shrink-0">구역장</dt>
                        <div className="text-grey-5">|</div>
                        <dd className="text-grey-9 font-medium">{zone.leader}</dd>
                      </div>
                    )}
                    {zone.time && (
                      <div className="flex gap-3">
                        <dt className="text-grey-5 font-medium w-10 shrink-0">모임</dt>
                        <div className="text-grey-5">|</div>
                        <dd className="text-grey-9">{zone.time}</dd>
                      </div>
                    )}
                    {zone.location && (
                      <div className="flex gap-3">
                        <dt className="text-grey-5 font-medium w-10 shrink-0">장소</dt>
                        <div className="text-grey-5">|</div>
                        <dd className="text-grey-9">{zone.location}</dd>
                      </div>
                    )}
                    {zone.members != null && (
                      <div className="flex gap-3">
                        <dt className="text-grey-5 font-medium w-10 shrink-0">인원</dt>
                        <div className="text-grey-5">|</div>
                        <dd className="text-grey-9">총 {zone.members}명</dd>
                      </div>
                    )}
                  </dl>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 오늘의 묵상 */}
        {contentTab === "NURTURE_DEVOTION" && (
          <div className="w-full">
            <div className="hidden md:flex items-center justify-between mb-4">
              <h2 className="text-sub-tit-2 font-bold text-grey-11">오늘의 묵상</h2>
              <a
                href={qtUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-body-4 text-blue-6 hover:underline"
              >
                새 탭에서 열기 ↗
              </a>
            </div>
            <div
              className="relative w-full rounded-2xl overflow-hidden border border-bluegrey-3"
              style={{ height: "var(--h-viewport-minus-260)", minHeight: "var(--size-600)" }}
            >
              <iframe
                src={qtUrl}
                title="오늘의 묵상 - QT Land"
                className="w-full h-full"
                loading="lazy"
              />
              {/* 사이트가 iframe 임베딩을 차단한 경우 표시되는 fallback */}
              <div className="absolute inset-0 -z-10 flex flex-col items-center justify-center gap-4 bg-bluegrey-1 text-grey-7">
                <svg
                  className="w-10 h-12 text-bluegrey-4"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={1.5}
                    d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                  />
                </svg>
                <p className="text-body-3">페이지를 불러올 수 없습니다.</p>
                <a
                  href={qtUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-5 py-2 rounded-full bg-primary text-white text-body-3 font-semibold hover:bg-blue-8 transition-colors"
                >
                  QT Land에서 보기
                </a>
              </div>
            </div>
          </div>
        )}

        {/* 제자훈련 */}
        {contentTab === "NURTURE_DISCIPLE" && (
          <div>
            <div className="hidden md:block mb-8">
              <h2 className="text-sub-tit-2 font-bold text-grey-11 mb-2">제자훈련</h2>
              <p className="text-body-2 text-grey-7">
                그리스도의 제자로 세워지기 위한 체계적인 훈련 과정입니다.
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 md:gap-8">
              {/* 안내 배너 */}
              <div className="rounded-2xl border border-bluegrey-2 shadow-[var(--shadow-card-sm)] bg-white px-5 py-6 md:px-8 md:py-10 h-full flex flex-col gap-5 md:gap-8">
                <div>
                  <h3 className="text-sub-tit-4 md:text-sub-tit-2 font-bold text-grey-11 mb-5 md:mb-10">
                    {church.name} 제자훈련학교
                  </h3>
                  {DISCIPLE_TRAINING_INFO.length > 0 && (
                    <dl className="flex flex-col gap-2">
                      {DISCIPLE_TRAINING_INFO.map(({ label, value }) => (
                        <div key={label} className="flex gap-3 text-body-4 md:text-body-3">
                          <dt className="text-grey-5 font-medium w-10 shrink-0">{label}</dt>
                          <div className="text-grey-4">|</div>
                          <dd className="text-grey-9 font-medium">{value}</dd>
                        </div>
                      ))}
                    </dl>
                  )}
                </div>

                {DISCIPLE_TRAINING_NOTE && (
                  <p className="text-body-5 md:text-body-4 text-primary leading-relaxed whitespace-pre-line rounded-xl">
                    {DISCIPLE_TRAINING_NOTE}
                  </p>
                )}
              </div>

              {/* 단계별 과정 — 타임라인 */}
              {DISCIPLE_TRAINING.length > 0 ? (
                <ol className="rounded-2xl border border-bluegrey-2 shadow-[var(--shadow-card-sm)] bg-white px-5 py-6 md:px-8 md:py-10">
                  {DISCIPLE_TRAINING.map(({ name, schedule, location, desc }, idx) => (
                    <li key={name} className="group relative flex gap-4">
                      {/* rail: 점 + 세로선 */}
                      <div className="flex flex-col items-center w-3 shrink-0">
                        <span className="w-3 h-3 rounded-full bg-bluegrey-4 mt-1.5 shrink-0 transition-all group-hover:bg-primary group-hover:shadow-[var(--shadow-focus-ring-sm)]" />
                        {idx < DISCIPLE_TRAINING.length - 1 && (
                          <span className="flex-1 w-0.5 bg-bluegrey-3" />
                        )}
                      </div>
                      {/* 내용 */}
                      <div
                        className={`flex-1 -mt-0.5 ${idx < DISCIPLE_TRAINING.length - 1 ? "mb-5 md:mb-8" : ""}`}
                      >
                        <h3 className="text-body-3 md:text-sub-tit-5 font-bold text-grey-11 mb-1 transition-colors group-hover:text-primary">
                          {name}
                        </h3>
                        {desc && (
                          <p className="text-body-5 md:text-body-4 text-grey-6 mb-2">{desc}</p>
                        )}
                        {(schedule || location) && (
                          <p className="text-body-6 md:text-body-5 text-grey-5">
                            {[schedule, location].filter(Boolean).join(" · ")}
                          </p>
                        )}
                      </div>
                    </li>
                  ))}
                </ol>
              ) : (
                <EmptyState message="등록된 제자훈련 과정이 없습니다." />
              )}
            </div>
          </div>
        )}

        {/* 양육프로그램 */}
        {contentTab === "NURTURE_PROGRAM" && (
          <div>
            <div className="hidden md:block mb-8">
              <h2 className="text-sub-tit-2 font-bold text-grey-11 mb-2">양육프로그램</h2>
              <p className="text-body-2 text-grey-7">
                단계별 신앙 성장을 위한 양육 프로그램을 운영합니다.
              </p>
            </div>

            {NURTURE_PROGRAMS.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 md:gap-8">
                {NURTURE_PROGRAMS.map((prog) => (
                  <div
                    key={prog.title}
                    className="border border-bluegrey-2 shadow-[var(--shadow-card-sm)] rounded-2xl p-4 md:p-6 bg-white"
                  >
                    <h3 className="text-body-3 md:text-sub-tit-5 font-bold text-grey-11 mb-3 md:mb-4">
                      {prog.title}
                    </h3>
                    <dl className="space-y-2 text-body-5 md:text-body-4">
                      {prog.level && (
                        <div className="flex gap-3">
                          <dt className="text-grey-5 font-medium w-10 shrink-0">난이도</dt>
                          <div className="text-grey-5">|</div>
                          <dd className="text-grey-9">{prog.level}</dd>
                        </div>
                      )}
                      {prog.duration && (
                        <div className="flex gap-3">
                          <dt className="text-grey-5 font-medium w-10 shrink-0">기간</dt>
                          <div className="text-grey-5">|</div>
                          <dd className="text-grey-9">{prog.duration}</dd>
                        </div>
                      )}
                      {prog.schedule && (
                        <div className="flex gap-3">
                          <dt className="text-grey-5 font-medium w-10 shrink-0">일정</dt>
                          <div className="text-grey-5">|</div>
                          <dd className="text-grey-9">{prog.schedule}</dd>
                        </div>
                      )}
                    </dl>
                  </div>
                ))}
              </div>
            ) : (
              <EmptyState message="등록된 양육 프로그램이 없습니다." />
            )}
          </div>
        )}

        {/* 양육/훈련 게시판 */}
        {contentTab === "NURTURE_BOARD" && (
          <div>
            {selectedPost ? (
              /* 상세 보기 */
              <div>
                {/* 목록으로 버튼 */}
                <button
                  onClick={() => setSelectedPost(null)}
                  className="flex items-center gap-3 text-bluegrey-8 hover:text-primary transition-colors text-body-4 mb-4 group"
                >
                  <img
                    src={ArrowLeft}
                    alt=""
                    className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity"
                  />
                  목록으로
                </button>
                <div className="border-b border-bluegrey-3 mb-6" />

                <div className="border border-grey-3 rounded-2xl overflow-hidden">
                  {/* 상세 헤더 */}
                  <div className="border-b border-grey-3 px-8 py-6">
                    <div className="flex items-center gap-2 mb-3">
                      <span
                        className={`text-body-5 font-bold px-2.5 py-1 rounded-md ${CATEGORY_COLORS[selectedPost.category]}`}
                      >
                        {selectedPost.category}
                      </span>
                    </div>
                    <h2 className="text-sub-tit-3 font-bold text-grey-11 mb-3">
                      {selectedPost.title}
                    </h2>
                    <div className="flex items-center gap-4 text-body-5 text-grey-6">
                      <span><MemberNameLink memberId={selectedPost.authorMemberId} name={selectedPost.author} /></span>
                      <span>·</span>
                      <span>{selectedPost.date}</span>
                    </div>
                  </div>
                  {/* 본문 */}
                  <div className="px-8 py-8 min-h-[var(--size-150)]">
                    <p className="text-body-3 text-grey-9 whitespace-pre-wrap">
                      {selectedPost.body}
                    </p>
                  </div>
                </div>
              </div>
            ) : (
              /* 목록 보기 — 스마트 주보 목록 화면과 같은 느낌: 제목/필터 없이 검색 바로 아래 표 */
              <div>
                <SearchInput
                  className="max-w-md mb-5 md:mb-8"
                  value={boardQuery}
                  onChange={(e) => {
                    setBoardQuery(e.target.value);
                    setBoardPage(1);
                  }}
                  placeholder="게시글 검색"
                />

                {boardPosts.length === 0 ? (
                  <EmptyState
                    message={boardQuery ? "검색 결과가 없습니다." : "등록된 게시글이 없습니다."}
                    className="min-h-60 mb-5 md:mb-8"
                  />
                ) : (
                  <>
                    <div className="border border-grey-3 rounded-2xl overflow-hidden mb-5 md:mb-8 md:rounded-none md:border-x-0">
                      <div className="grid grid-cols-[var(--grid-nurture-mobile)] md:grid-cols-[var(--grid-nurture-desktop)] bg-grey-1 border-b border-grey-3 py-2.5 px-2 md:py-4 md:px-4 text-body-6 md:text-body-5 font-semibold text-grey-7">
                        <span className="text-center">분류</span>
                        <span className="text-left px-2 md:px-3">제목</span>
                        <span className="text-center">작성자</span>
                        <span className="text-center">날짜</span>
                      </div>
                      {boardPosts.map((post) => (
                        <div role="group" tabIndex={0} onKeyDown={(event) => { if(event.target === event.currentTarget && (event.key === "Enter" || event.key === " ")) { event.preventDefault();event.currentTarget.click(); } }}
                          key={post.id}
                          onClick={() => setSelectedPost(post)}
                          className="w-full grid grid-cols-[var(--grid-nurture-mobile)] md:grid-cols-[var(--grid-nurture-desktop)] items-center border-b border-grey-3 last:border-b-0 hover:bg-bluegrey-2 transition-colors px-2 py-2.5 md:px-4 md:py-4 text-left"
                        >
                          <div className="flex justify-center">
                            <span
                              className={`px-1.5 py-0.5 rounded-full text-body-6 md:text-body-5 font-semibold text-center w-fit ${CATEGORY_COLORS[post.category]}`}
                            >
                              {post.category}
                            </span>
                          </div>
                          <span className="text-body-5 md:text-body-3 text-grey-10 px-2 md:px-3 truncate text-left">
                            {post.title}
                          </span>
                          <span className="text-body-6 md:text-body-5 text-grey-6 text-center">
                            <MemberNameLink memberId={post.authorMemberId} name={post.author} />
                          </span>
                          <span className="text-body-6 md:text-body-5 text-grey-5 text-center">
                            {post.date}
                          </span>
                        </div>
                      ))}
                    </div>

                    <div className="flex items-center justify-center gap-0.5 md:gap-1">
                      <PageBtn
                        onClick={() => setBoardPage((p) => Math.max(1, p - 1))}
                        disabled={boardPage === 1}
                        label="‹"
                      />
                      {Array.from({ length: boardTotalPages }, (_, i) => i + 1).map((p) => (
                        <PageBtn
                          key={p}
                          onClick={() => setBoardPage(p)}
                          active={p === boardPage}
                          label={String(p)}
                        />
                      ))}
                      <PageBtn
                        onClick={() => setBoardPage((p) => Math.min(boardTotalPages, p + 1))}
                        disabled={boardPage === boardTotalPages}
                        label="›"
                      />
                    </div>
                  </>
                )}
              </div>
            )}
          </div>
        )}

        {/* 성경읽기/쓰기 */}
        {contentTab === "NURTURE_BIBLE" && (
          <div className="flex flex-col items-center py-10">
            <h2 className="text-sub-tit-1 font-bold text-grey-12 mb-16 text-center">
              오늘 하실 신앙 활동은 무엇인가요?
            </h2>
            <div className="flex flex-col md:flex-row gap-6 items-center justify-center">
              <Link
                to="/말씀/쓰기"
                className="w-72 max-w-[90vw] h-80 bg-blue-8 rounded-2xl flex flex-col items-center justify-center gap-6 text-white hover:bg-blue-9 transition-colors"
              >
                <span className="text-sub-tit-3 font-semibold">성경 쓰기</span>
                <svg
                  className="w-16 h-16"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125M18 14v4.75A2.25 2.25 0 0115.75 21H5.25A2.25 2.25 0 013 18.75V8.25A2.25 2.25 0 015.25 6H10"
                  />
                </svg>
              </Link>
              <Link
                to="/말씀/읽기"
                className="w-72 max-w-[90vw] h-80 bg-white border-2 border-blue-3 rounded-2xl flex flex-col items-center justify-center gap-6 text-grey-11 hover:bg-blue-1 transition-colors"
              >
                <span className="text-sub-tit-3 font-semibold">성경 읽기</span>
                <svg
                  className="w-16 h-16"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                  strokeWidth={1.5}
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0018 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
                  />
                </svg>
              </Link>
            </div>
          </div>
        )}
      </div>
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
