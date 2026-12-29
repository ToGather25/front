import MemberNameLink from "@/components/common/MemberNameLink";
import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import SearchSuggestionsPanel from "@/components/common/SearchSuggestionsPanel";
import { useFetch } from "@/hooks/useFetch";
import { getNotices } from "@/services/noticeService";
import { getBroadcastRecentSermons, getBroadcastLive } from "@/services/sermonService";
import { getPhotos } from "@/services/galleryService";
import { getJuboWithSections } from "@/services/juboService";
import EmptyState from "@/components/common/EmptyState";
import { lookupVerseText, pickRandomVerse } from "@/utils/bibleVerse";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import IcoMenu01 from "@/assets/mob-icon/icon-main-menu-01.svg";
import IcoMenu02 from "@/assets/mob-icon/icon-main-menu-02.svg";
import IcoMenu03 from "@/assets/mob-icon/icon-main-menu-03.svg";
import IcoMenu04 from "@/assets/mob-icon/icon-main-menu-04.svg";
import IcoPin from "@/assets/mob-icon/pin-02.svg";

function MobileSearchBar() {
  const navigate = useNavigate();
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);

  // 엔터/검색 아이콘 제출 둘 다 여기로 — 추천 목록에서 어떤 항목을 고르든 상관없이
  // 항상 검색 결과 페이지로 보낸다(특정 화면으로 바로 건너뛰지 않는다).
  const handleSearch = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    setOpen(false);
    setQuery("");
    void navigate(`/검색?q=${encodeURIComponent(trimmed)}`);
  };

  return (
    <form onSubmit={handleSearch} className="relative px-4 pt-5 py-3">
      <div
        className={`w-full flex items-center gap-3 px-4 py-2.5 rounded-xl bg-bluegrey-2 border transition-colors ${
          open ? "border-bluegrey-7" : "border-transparent"
        }`}
      >
        <button type="submit" aria-label="검색">
          <img src={IcoSearch} className="w-4 h-4 shrink-0" alt="" />
        </button>
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onFocus={() => setOpen(true)}
          onBlur={() => setOpen(false)}
          onKeyDown={(e) => e.key === "Escape" && e.currentTarget.blur()}
          placeholder="검색어를 입력하세요."
          className="flex-1 min-w-0 bg-transparent border-0 outline-none text-body-4 text-grey-10 placeholder:text-grey-5"
        />
      </div>
      {open && (
        <SearchSuggestionsPanel
          query={query}
          onNavigate={(to) => {
            setOpen(false);
            setQuery("");
            void navigate(to);
          }}
          className="absolute left-4 right-4 top-full mt-1 z-30"
        />
      )}
    </form>
  );
}

function SectionHeader({ title, badge, live, to }) {
  return (
    <div className="flex items-center justify-between mb-3">
      <div className="flex items-center gap-2">
        <span className="text-body-2 font-bold text-grey-11">{title}</span>
        {badge && (
          <span className="px-2 py-1 rounded-full bg-blue-1 text-[length:var(--size-12)] font-semibold text-blue-5">
            {badge}
          </span>
        )}
        {live && (
          <span className="flex items-center gap-1 px-2.5 py-1 rounded-full bg-red-500 text-white text-[length:var(--size-11)] font-bold shadow-[var(--shadow-badge-danger)]">
            <span className="w-1.5 h-1.5 rounded-full bg-white" />
            LIVE
          </span>
        )}
      </div>
      {to && (
        <Link
          to={to}
          className="flex items-center gap-0.5 text-[length:var(--size-13)] text-grey-6"
        >
          더보기
          <svg
            className="w-3.5 h-3.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            viewBox="0 0 24 24"
          >
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
          </svg>
        </Link>
      )}
    </div>
  );
}

function IconGyojeokbu() {
  return (
    <svg
      className="w-8 h-8 text-grey-10"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.6"
      viewBox="0 0 24 24"
    >
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        d="M4.5 19.5A2.5 2.5 0 017 17h11M4.5 19.5A2.5 2.5 0 007 22h11a1 1 0 001-1V4a1 1 0 00-1-1H7a2.5 2.5 0 00-2.5 2.5v14z"
      />
    </svg>
  );
}

const QUICK_MENU = [
  { label: "교회소개", to: "/교회소개" },
  { label: "일정・소식", to: "/교회행사" },
  { label: "스마트 주보", to: "/주보" },
  { label: "교적부", to: "/교적부" },
];

function QuickMenu() {
  return (
    <div className="flex justify-center gap-5 pb-6">
      {QUICK_MENU.map((item, i) => (
        <Link key={item.label} to={item.to} className="flex flex-col items-center gap-3 w-14">
          <div className="w-full h-14 rounded-xl bg-bluegrey-2 flex items-center justify-center">
            {i === 0 && <img src={IcoMenu01} className="w8 h8" alt="" />}
            {i === 1 && <img src={IcoMenu02} className="w8 h8" alt="" />}
            {i === 2 && <img src={IcoMenu03} className="w8 h8" alt="" />}
            {i === 3 && <img src={IcoMenu04} className="w8 h8" alt="" />}
          </div>
          <span className="text-body-5 font-semibold text-grey-10 text-center">{item.label}</span>
        </Link>
      ))}
    </div>
  );
}

function ThisWeekMessageSection({ sermon }) {
  const verseText = sermon?.scripture ? lookupVerseText(sermon.scripture) : null;

  return (
    <section className="px-5 py-6">
      <SectionHeader title="이번 주 말씀" />
      <div className="rounded-xl bg-gradient-to-b from-bluegrey-2 to-white py-3 my-4 px-2">
        {sermon ? (
          <>
            <p
              className="text-body-4 px-6 py-2 font-semibold text-grey-10 leading-relaxed"
              style={{ fontFamily: '"Gowun Batang", serif' }}
            >
              "{verseText || sermon.scripture}"
            </p>
            <p className="text-body-5 text-bluegrey-7 text-right pr-4">— {sermon.scripture}</p>
          </>
        ) : (
          <p className="text-[length:var(--size-13)] text-bluegrey-7 text-center py-8">
            아직 준비된 말씀이 없습니다
          </p>
        )}
      </div>
    </section>
  );
}

function NoticeAlertSection({ notices }) {
  // 맨 위 강조 줄은 고정(featured) 공지 전용 — 고정 공지가 아니면 거기에 올리지 않고
  // "고정된 공지가 없습니다"로 비워 둔다. 고정이 아닌 나머지는 모두(고정 공지 자신만
  // 빼고) 아래 흰 배경 목록에 들어간다.
  const pinned = notices.find((n) => n.featured);
  const rest = notices.filter((n) => n !== pinned);
  return (
    <section className="px-5 py-6">
      <SectionHeader title="공지 알림" to="/공지사항" />
      {notices.length === 0 ? (
        <EmptyState message="등록된 공지가 없습니다." />
      ) : (
        <>
          {pinned ? (
            <Link
              to={`/공지사항?id=${pinned.id}`}
              className="flex items-center gap-2 rounded-xl bg-bluegrey-1 px-4 py-3.5 mb-3"
            >
              <img src={IcoPin} data-testid="notice-pin-icon" className="w-4 h-4 shrink-0" alt="" />
              <span className="flex-1 min-w-0 text-[length:var(--size-14)] font-medium text-grey-9 truncate">
                {pinned.title}
              </span>
              <span className="text-[length:var(--size-12)] text-grey-6 shrink-0">
                {pinned.date}
              </span>
            </Link>
          ) : (
            <div className="flex items-center justify-center rounded-xl bg-bluegrey-1 px-4 py-3.5 mb-3">
              <span className="text-[length:var(--size-14)] text-grey-6">
                고정된 공지가 없습니다.
              </span>
            </div>
          )}
          {rest.length > 0 && (
            <div className="flex flex-col rounded-xl bg-white px-4 shadow-[var(--shadow-card-md)]">
              {rest.slice(0, 3).map((n, i) => (
                <Link
                  key={n.id}
                  to={`/공지사항?id=${n.id}`}
                  className={`flex gap-3 py-3.5 ${
                    i > 0 ? "border-t border-dashed border-bluegrey-3" : ""
                  }`}
                >
                  <span
                    className={`w-1 h-4 rounded-full shrink-0 ${i === 0 ? "bg-primary" : "bg-blue-1"}`}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-[length:var(--size-13)] font-bold text-grey-11 leading-snug truncate">
                      {n.title}
                    </p>
                    <p className="text-[length:var(--size-12)] text-grey-6 mt-0.5">{n.date}</p>
                  </div>
                </Link>
              ))}
            </div>
          )}
        </>
      )}
    </section>
  );
}

function VideoSection({ youtubeUrl, title, subtitle, isLive, thumbnail }) {
  return (
    <section className="px-5 py-10 bg-bluegrey-2">
      <SectionHeader title="예배 목록" live={isLive} to="/말씀/설교" />
      <div className="block">
        <div className="aspect-video rounded-xl overflow-hidden bg-primary-darker relative">
          {thumbnail && (
            // 유튜브 썸네일은 영상 원본 비율에 따라 좌우에 검은 여백이 박혀서 오는 경우가
            // 있다 — 컨테이너보다 10%씩 크게 깔아 그 여백이 밖으로 밀려나게 한다.
            <img
              src={thumbnail}
              alt="예배 목록"
              className="absolute -inset-[10%] w-[120%] h-[120%] max-w-none object-cover"
            />
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/30 to-transparent" />
          <a href={youtubeUrl || "#"} target="_blank" rel="noopener noreferrer" className="absolute inset-0 z-10" aria-label={`${title} 영상 보기`} />
          <div className="absolute bottom-3 left-3 right-3 z-20 pointer-events-none flex flex-col gap-1.5">
            <p className="text-white text-[length:var(--size-16)] font-bold leading-snug line-clamp-2">
              {title}
            </p>
            {subtitle && (
              <span className="self-start py-1 rounded text-white text-[length:var(--size-12)] font-medium line-clamp-1">
                {subtitle}
              </span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}

function GallerySection({ photos }) {
  return (
    <section className="px-5 py-6">
      <SectionHeader title="갤러리" to="/갤러리" />
      {photos.length === 0 ? (
        <EmptyState message="등록된 사진이 없습니다." />
      ) : (
        <div className="flex gap-3 overflow-x-auto -mx-5 px-5 scrollbar-hide">
          {photos.map((p) => (
            <Link
              key={p.id}
              to="/갤러리"
              className="relative shrink-0 w-[var(--size-298)] h-[var(--size-186)] rounded-[var(--size-10)] overflow-hidden bg-grey-3"
            >
              {p.imageUrl && (
                <img
                  src={p.imageUrl}
                  alt=""
                  className="absolute inset-0 w-full h-full object-cover"
                />
              )}
              <div className="absolute inset-0 bg-gradient-to-b from-black/10 to-black/40" />
              <div className="absolute bottom-4 left-4 right-4 text-white">
                <p className="text-body-4 font-semibold">{p.title}</p>
                <p className="text-body-5 text-white/70">{p.date}</p>
              </div>
            </Link>
          ))}
        </div>
      )}
    </section>
  );
}

export default function MobileHome() {
  const { church } = useChurch();
  const { data: noticeResponse = { data: [] } } = useFetch(
    () => getNotices(church.id, { limit: 10 }),
    [church.id],
    { data: [] },
  );
  // 유튜브 채널의 최신 업로드/라이브 여부는 백엔드가 서버에서 조회해 내려준다(키 보호 +
  // Redis 캐시) — 프론트가 구글 API를 직접 부르지 않는다(getBroadcastLive/Sermons 참고).
  const { data: recentSermons = [] } = useFetch(
    () => getBroadcastRecentSermons(church.id, 1),
    [church.id],
    [],
  );
  const { data: photos = [] } = useFetch(() => getPhotos(church.id, { limit: 6 }), [church.id], []);
  const { data: live } = useFetch(() => getBroadcastLive(church.id), [church.id], null);
  // juboId를 안 주면 getJuboWithSections가 최신 발행 주보를 가져온다 — 이번 주 주보가
  // 아직 발행 전이어도 자동으로 가장 최근 발행본(지난 주 등)으로 대체된다. 대표 설교
  // 본문(SERMON_NOTE.scripture) 범위 안에서 절 하나를 무작위로 골라 보여준다 — 무작위
  // 선택은 렌더 중이 아니라 이 fetch 콜백(비동기 콜백) 안에서 한 번만 일어나므로, 리렌더될
  // 때마다 다시 뽑히지 않고 impure-during-render 경고도 없다. 발행 주보가 없거나 대표
  // 본문이 비어있으면 null(아래에서 "아직 준비된 말씀이 없습니다"로 표시).
  const { data: thisWeekSermon } = useFetch(
    async () => {
      const sections = await getJuboWithSections(church.id);
      const scripture = sections?.sections?.sermonNote?.scripture;
      const picked = scripture ? pickRandomVerse(scripture) : null;
      return picked ? { scripture: picked } : null;
    },
    [church.id],
    null,
  );
  const latestVideo = recentSermons[0];
  const isLive = live?.live === true;
  const videoTitle = isLive ? live.title || "실시간 예배" : (latestVideo?.title ?? "");
  const videoSubtitle = isLive
    ? "실시간 예배 중"
    : latestVideo?.date
      ? <>{latestVideo.date} | <MemberNameLink memberId={church.staff?.headPastor?.name ? church.staff.headPastor.memberId : null} name={church.staff?.headPastor?.name || church.pastor || "담임목사"} /></>
      : <MemberNameLink memberId={church.staff?.headPastor?.name ? church.staff.headPastor.memberId : null} name={church.staff?.headPastor?.name || church.pastor || "담임목사"} />;

  return (
    <div className="flex flex-col bg-white">
      <MobileSearchBar />
      <ThisWeekMessageSection sermon={thisWeekSermon} />
      <QuickMenu />
      <VideoSection
        youtubeUrl={
          isLive && live?.videoId
            ? `https://www.youtube.com/watch?v=${live.videoId}`
            : latestVideo
              ? `https://www.youtube.com/watch?v=${latestVideo.videoId}`
              : (live?.fallbackUrl ?? church.social?.youtube)
        }
        title={videoTitle}
        subtitle={videoSubtitle}
        isLive={isLive}
        thumbnail={latestVideo?.thumbnailUrl}
      />
      <NoticeAlertSection notices={noticeResponse.data} />
      <GallerySection photos={photos} />
    </div>
  );
}
