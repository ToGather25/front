import { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import MobilePageHeader from "@/components/common/MobilePageHeader";
import { getBroadcastRecentSermons } from "@/services/sermonService";
import ArrowLeft from "@/assets/web-icon/arrow-narrow-left.svg";
import BtnArrow from "@/assets/web-icon/btn-arrow.svg";
import PlayButton from "@/assets/web-icon/play-button.svg";

const FETCH_LIMIT = 50;

// 테스트용 mock 데이터
const MOCK_SERMON = {
  id: "test-sermon-1",
  title: "믿음으로 사는 삶",
  sermonDate: "2026.09.26",
  youtubeVideoId: "0kpFz0-uGdc",
  description: "",
};

export default function WordSermonDetail() {
  const { id: videoId } = useParams();
  const navigate = useNavigate();
  const { church } = useChurch();
  const [sermon, setSermon] = useState(undefined); // undefined=로딩중, null=없음
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    let cancelled = false;
    setSermon(undefined);
    setPlaying(false);
    // 상세 전용 조회 API가 없다 — 유튜브 채널 최근 업로드 목록(영상ID/제목/날짜/썸네일
    // 전부 포함) 안에서 같은 videoId를 찾는다.
    getBroadcastRecentSermons(church.id, FETCH_LIMIT)
      .then((list) => {
        if (cancelled) return;
        const found = list.find((s) => s.videoId === videoId);
        if (!found) {
          // 테스트 모드: mock 데이터 사용 (URL에 test 파라미터가 있을 때)
          const params = new URLSearchParams(window.location.search);
          if (params.get("test") === "true") {
            setSermon(MOCK_SERMON);
            return;
          }
          setSermon(null);
          return;
        }
        setSermon({
          id: found.videoId,
          title: found.title,
          sermonDate: found.date,
          youtubeVideoId: found.videoId,
          thumbnailUrl: found.thumbnailUrl,
          description: found.description,
        });
      })
      .catch((err) => {
        if (cancelled) return;
        console.error("[WordSermonDetail] 설교 목록 조회 실패:", err);
        setSermon(null);
      });
    return () => {
      cancelled = true;
    };
  }, [church.id, videoId]);

  if (sermon === undefined) {
    return (
      <div className="max-w-3xl mx-auto px-4 py-10 md:py-24 md:px-8">
        <div
          className="w-full rounded-2xl bg-grey-2 animate-pulse"
          style={{ aspectRatio: "16/9" }}
        />
      </div>
    );
  }

  if (sermon === null) {
    return (
      <div className="max-w-3xl mx-auto px-8 py-24 text-center">
        <p className="text-sub-tit-5 md:text-sub-tit-4 text-grey-6">설교를 찾을 수 없습니다.</p>
        <button
          onClick={() => navigate("/말씀/설교")}
          className="mt-6 px-4 py-2 md:px-5 md:py-2.5 bg-blue-7 text-white rounded-xl text-body-5 md:text-body-3 font-medium hover:bg-blue-8 transition-colors"
        >
          목록으로 돌아가기
        </button>
      </div>
    );
  }

  return (
    <div>
      <MobilePageHeader title="예배·방송" onBack={() => navigate("/말씀/설교")} className="md:hidden" />
      {/* Hero */}
      <div className="hidden md:flex relative h-[var(--size-150)] bg-blue-9 items-end overflow-hidden">
        <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
        <div className="relative max-w-[var(--size-1400)] mx-auto px-8 lg:px-12 xl:px-16 pb-8 w-full">
          <h1 className="text-headline-4 font-bold text-white">예배·방송</h1>
        </div>
      </div>

      <div className="max-w-5xl mx-auto px-4 py-4 md:py-12 md:px-8">
        {/* 목록으로 버튼 */}
        <button
          onClick={() => navigate("/말씀/설교")}
          className="hidden md:flex items-center gap-3 text-bluegrey-8 hover:text-primary transition-colors text-body-4 mb-4 group"
        >
          <img src={ArrowLeft} alt="" className="w-5 h-5 opacity-80 group-hover:opacity-100 transition-opacity" />
          목록으로
        </button>
        <div className="hidden md:block border-b border-bluegrey-3 mb-6" />

        {/* 영상 플레이어 */}
        <div
          className="w-full rounded-2xl overflow-hidden bg-grey-11 shadow-xl mb-4 md:mb-6"
          style={{ aspectRatio: "16/9" }}
        >
          {sermon.youtubeVideoId ? (
            playing ? (
              <iframe
                src={`https://www.youtube.com/embed/${sermon.youtubeVideoId}?autoplay=1`}
                title={sermon.title}
                className="w-full h-full"
                allow="accelerometer; autoplay; encrypted-media"
                allowFullScreen
              />
            ) : (
              <button
                onClick={() => setPlaying(true)}
                aria-label="영상 재생"
                className="group relative w-full h-full"
                style={{
                  backgroundImage: `url('${sermon.thumbnailUrl || `https://i.ytimg.com/vi/${sermon.youtubeVideoId}/hqdefault.jpg`}')`,
                  backgroundSize: "cover",
                  backgroundPosition: "center",
                }}
              >
                <div className="absolute inset-0 bg-black/40 group-hover:bg-black/70 transition-colors" />
                <img
                  src={PlayButton}
                  alt=""
                  className="absolute inset-0 m-auto w-10 h-10 md:w-16 md:h-16"
                />
                <div className="absolute left-3 bottom-3 md:left-6 md:bottom-6 text-left">
                  <p className="text-body-6 md:text-body-5 text-white/80 mb-1">{sermon.sermonDate}</p>
                  <p className="text-body-4 md:text-sub-tit-4 font-bold text-white line-clamp-2">{sermon.title}</p>
                </div>
              </button>
            )
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center gap-3 md:gap-4">
              <svg className="w-10 h-10 md:w-14 md:h-14 text-grey-5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
              </svg>
              {church?.social?.youtube && (
                <a
                  href={church.social.youtube}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-4 py-2 md:px-5 md:py-2.5 rounded-full bg-red-600 text-white text-body-5 md:text-body-3 font-semibold hover:bg-red-700 transition-colors"
                >
                  YouTube에서 보기
                </a>
              )}
            </div>
          )}
        </div>

        {/* 설교 정보 */}
        <div className="flex items-center justify-between gap-3 mb-6 px-1">
          <h2 className="text-caption font-bold md:text-body-4 text-bluegrey-9 min-w-0">
            {sermon.description || "설교 설명이 아직 등록되지 않았습니다."}
          </h2>
          {/* 주보 보기 버튼 */}
          <button
            onClick={() => navigate("/주보")}
            className="flex items-center gap-1.5 md:gap-2 px-3 py-2 md:px-5 md:py-3 rounded-full font-semibold text-body-6 md:text-body-4 text-bluegrey-9 bg-bluegrey-2 hover:text-white hover:bg-blue-6 transition-all group shrink-0"
          >
            예배 주보 보기
            <svg
              className="w-3.5 h-3.5 md:w-5 md:h-5 text-bluegrey-9 group-hover:text-white transition-colors"
              viewBox="0 0 36 36"
              fill="none"
            >
              <path
                d="M13.5 27L22.5 18L13.5 9"
                stroke="currentColor"
                strokeWidth={2}
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
}
