import MemberNameLink from "@/components/common/MemberNameLink";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getBroadcastLive, getBroadcastRecentSermons } from "@/services/sermonService";
import { getJuboWithSections } from "@/services/juboService";
import { lookupVerseText, pickRandomVerse } from "@/utils/bibleVerse";
import BubbleLoader from "@/components/common/BubbleLoader";
import rightArrow from "@/assets/web-icon/right-arrow.svg";
import quoteRight from "@/assets/web-icon/quote-right.svg";

export default function MessageSection() {
  const { church } = useChurch();
  // 유튜브 채널의 최신 업로드/라이브 여부는 백엔드가 서버에서 조회해 내려준다(키 보호 +
  // Redis 캐시) — 프론트가 구글 API를 직접 부르지 않는다(getBroadcastLive/Sermons 참고).
  const { data: recentSermons = [], loading } = useFetch(
    () => getBroadcastRecentSermons(church.id, 1),
    [church.id],
    [],
  );
  const { data: live } = useFetch(() => getBroadcastLive(church.id), [church.id], null);
  // "이번 주 말씀"은 영상 카드와 별개로, 주보의 대표 설교 본문(SERMON_NOTE.scripture)에서
  // 가져온다(MobileHome.jsx의 ThisWeekMessageSection과 동일한 로직) — 전에는 유튜브 영상
  // 설명(description) 첫 줄을 썼는데, 그건 주보에서 설정한 말씀과 무관해서 모바일과 다르게
  // 보였다. juboId를 안 주면 getJuboWithSections가 최신 발행 주보를 자동으로 가져온다.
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
  const isLive = live?.live === true;
  const latestVideo = recentSermons[0];
  const sermon = isLive
    ? {
        title: live.title || "실시간 예배",
        date: "실시간 예배 중",
        preacher: "",
        youtubeUrl: `https://www.youtube.com/watch?v=${live.videoId}`,
        thumbnail: null,
        isLive: true,
      }
    : latestVideo && {
        title: latestVideo.title,
        date: latestVideo.date,
        preacher: church.staff?.headPastor?.name || church.pastor || "담임목사",
        preacherMemberId:church.staff?.headPastor?.name ? church.staff.headPastor.memberId : null,
        youtubeUrl: `https://www.youtube.com/watch?v=${latestVideo.videoId}`,
        thumbnail: latestVideo.thumbnailUrl || null,
        isLive: false,
      };
  const verseText = thisWeekSermon?.scripture ? lookupVerseText(thisWeekSermon.scripture) : null;

  return (
    <div>
      <div className="max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16">
        {/* 타이틀 */}
        <div className="text-center mb-12 short:mb-8">
          <p className="text-pale text-headline-5 short:text-sub-tit-3 font-semibold mb-4">Message</p>
          <h2 className="text-grey-12 text-section-title short:text-headline-4 font-bold">{church.name} 말씀</h2>
        </div>
      </div>

      {/* 본문 - 배경과 overlap */}
      <div className="relative">
        {/* 배경 - 화면 전체 너비, 예배시간 약간 위부터 시작 */}
        <div className="absolute top-1/3 left-0 right-0 bg-bluegrey-1 py-45 -mt-12" />

        <div className="max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16 relative z-10">
          <div className="flex gap-10 items-end">
            {/* 설교 카드 */}
            {loading ? (
              <div className="flex-[1.2] short:flex-[0.8] h-[var(--size-450)] short:h-[var(--size-380)] bg-grey-2 rounded-3xl p-[var(--size-60)] flex items-center justify-center shadow-xl">
                <BubbleLoader size="lg" />
              </div>
            ) : sermon ? (
              <div
                onClick={() => sermon.youtubeUrl && window.open(sermon.youtubeUrl, "_blank")}
                className={`flex-[1.2] short:flex-[0.8] h-[var(--size-450)] short:h-[var(--size-380)] rounded-3xl px-10 pb-10 flex flex-col justify-end cursor-pointer shadow-2xl transition-shadow relative overflow-hidden group ${
                  sermon.thumbnail ? "" : "bg-primary"
                }`}
              >
                {/* 유튜브 썸네일은 영상 원본 비율에 따라 좌우에 검은 여백이 박혀서 오는 경우가
                    있다 — 카드보다 10%씩 크게 깔아 그 여백이 카드 밖으로 밀려나게 한다. */}
                {sermon.thumbnail && (
                  <div
                    className="absolute -inset-[10%]"
                    style={{
                      backgroundImage: `url('${sermon.thumbnail}')`,
                      backgroundSize: "cover",
                      backgroundPosition: "center",
                    }}
                  />
                )}

                {/* 오버레이 */}
                <div className="absolute inset-0 bg-gradient-to-b from-grey-11/20 to-grey-11/80 group-hover:from-grey-11/30 group-hover:to-grey-11/85 transition-colors" />

                {/* 콘텐츠 */}
                <div className="relative z-10">
                  <h3 className="text-white text-headline-5 short:text-sub-tit-2 font-semibold leading-tight mb-4">
                    {sermon.title}
                  </h3>
                  <div className="text-white space-y-1">
                    <p className="text-headline-6">
                      {sermon.date}{sermon.preacher && <> | <MemberNameLink memberId={sermon.preacherMemberId} name={sermon.preacher} /></>}
                    </p>
                  </div>
                </div>

                {/* 화살표 버튼 - hover 시 표시, 오른쪽 아래, 계속 바운스 */}
                {sermon.youtubeUrl && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      window.open(sermon.youtubeUrl, "_blank");
                    }}
                    className="absolute bottom-12 right-14 opacity-0 group-hover:opacity-100 animate-bounceRight transition-opacity z-20 hover:scale-110 transition-transform"
                    aria-label="YouTube에서 보기"
                  >
                    <img src={rightArrow} alt="" className="w-11 h-11 drop-shadow-lg" />
                  </button>
                )}

                {/* LIVE 배지 */}
                {sermon.isLive && (
                  <span className="absolute top-6 left-6 flex items-center gap-1.5 bg-red-500 text-white text-xs font-bold px-2.5 py-1 rounded-sm z-20 shadow-[var(--shadow-badge-danger)]">
                    <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                    LIVE
                  </span>
                )}
              </div>
            ) : (
              <div className="flex-[1.2] short:flex-[0.8] h-[var(--size-548)] short:h-[var(--size-380)] bg-grey-1 rounded-[var(--size-32)] p-[var(--size-60)] flex items-center justify-center border border-grey-3">
                <p className="text-grey-6">설교 정보를 불러올 수 없습니다.</p>
              </div>
            )}

            {/* 말씀 인용 */}
            <div className="flex-1 relative flex flex-col items-start justify-start pt-8 self-start">
              <img
                src={quoteRight}
                alt=""
                className="absolute top-20 short:top-10 right-0 w-24 h-24 short:w-16 short:h-16 opacity-80"
              />
              <p className="text-headline-5 short:text-sub-tit-3 pt-30 short:pt-15 font-bold text-primary">
                이번 주 말씀
              </p>
              <p className="text-body-2 short:text-body-3 text-grey-9 mt-10 short:mt-6 max-w-xs line-clamp-4">
                {verseText
                  ? `"${verseText}"`
                  : thisWeekSermon?.scripture || "아직 준비된 말씀이 없습니다."}
              </p>
              {verseText && thisWeekSermon?.scripture && (
                <p className="text-body-5 text-grey-5 mt-5 w-full text-right">
                  -  {thisWeekSermon.scripture}
                </p>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
