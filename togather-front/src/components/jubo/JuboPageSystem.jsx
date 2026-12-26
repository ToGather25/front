import { useEffect, useRef, useState } from "react";

// 커스텀 스크롤바 트랙 위아래 여백(px) — 배경 가장자리에서 떨어뜨리는 용도.
const THUMB_TRACK_INSET = 42;

/** topic(예배/소식/봉사/예물/후원)을 다루는 첫 페이지의 인덱스 — 없으면 표지(0페이지)로. */
function pageIndexForTopic(pages, topic) {
  if (!topic) return 0;
  const idx = pages.findIndex((p) => p.topics?.includes(topic));
  return idx === -1 ? 0 : idx;
}

export default function JuboPageSystem({
  issue,
  pages,
  onDownloadPdf,
  isDownloadingPdf = false,
  initialTopic,
}) {
  const PAGES = pages;
  const [currentPageIndex, setCurrentPageIndex] = useState(() => pageIndexForTopic(PAGES, initialTopic));

  // 검색 등 같은 /주보 경로의 다른 tab 쿼리로 이동하면 컴포넌트가 리마운트되지
  // 않고 initialTopic prop만 바뀐다 — 그 경우에만 페이지를 다시 맞춘다(사용자가 직접
  // 넘기고 있는 페이지를 매 렌더 되돌리면 안 되므로 initialTopic 변경에만 반응한다).
  useEffect(() => {
    if (initialTopic) setCurrentPageIndex(pageIndexForTopic(PAGES, initialTopic));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialTopic]);
  const thumbScrollRef = useRef(null);
  const [thumbBar, setThumbBar] = useState({ height: 0, top: 0 });

  const handlePageChange = (newIndex) => {
    setCurrentPageIndex(newIndex);
  };

  useEffect(() => {
    const el = thumbScrollRef.current;
    if (!el) return;

    const updateThumbBar = () => {
      const { scrollTop, scrollHeight, clientHeight } = el;
      if (scrollHeight <= clientHeight) {
        setThumbBar({ height: 0, top: 0 });
        return;
      }
      // 트랙 위아래에 여백을 둬서 스크롤바가 컨테이너 가장자리에 바로 붙지 않게 한다.
      const trackHeight = clientHeight - THUMB_TRACK_INSET * 2;
      const height = Math.max((trackHeight / scrollHeight) * trackHeight, 24);
      const top =
        THUMB_TRACK_INSET + (scrollTop / (scrollHeight - clientHeight)) * (trackHeight - height);
      setThumbBar({ height, top });
    };

    updateThumbBar();
    el.addEventListener("scroll", updateThumbBar);
    return () => el.removeEventListener("scroll", updateThumbBar);
  }, []);

  const currentPage = PAGES[currentPageIndex];
  const CurrentComponent = currentPage.Component;

  return (
    <div className="bg-white">
      {/* 서브 헤더 */}
      <div>
        {/* 첫 번째 줄: 목록으로, 주보 제목 */}
        <div className="border-b border-bluegrey-3">
          <div className="max-w-[var(--size-1400)] mx-auto px-8 lg:px-16 xl:px-20 py-4 flex items-center justify-between">
            <button
              onClick={() => {}} // 목록으로 이동 로직 (아직 미구현)
              className="flex items-center gap-2 text-body-4 font-medium text-primary hover:opacity-70"
            >
              <span>←</span>
              <span>목록으로</span>
            </button>
            <div className="w-24" />
          </div>
        </div>

        {/* 두 번째 줄: 날짜와 PDF 다운로드 (양쪽 정렬) */}
        <div className="max-w-[var(--size-1400)] mx-auto px-8 lg:px-16 xl:px-20 pt-8 pb-5 flex items-center justify-between">
          <div className="flex items-center gap-4 mb-1">
            <div className="w-1.5 h-6 bg-primary rounded" />
            <span className="text-headline-5 font-semibold">{issue?.dateLabel || ""} 주보</span>
          </div>

          <button
            onClick={onDownloadPdf}
            disabled={isDownloadingPdf || !issue}
            aria-busy={isDownloadingPdf}
            className="flex items-center justify-center gap-2 text-blue-4 border border-blue-4 rounded-lg px-3 py-1.5 hover:opacity-50 transition-opacity text-body-5 font-medium disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:opacity-50"
          >
            {isDownloadingPdf ? (
              <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" />
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8v3a5 5 0 00-5 5H4z"
                />
              </svg>
            ) : (
              <svg
                className="w-4 h-4"
                fill="none"
                stroke="currentColor"
                strokeWidth="1.5"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  d="M3 16.5v2.25A2.25 2.25 0 005.25 21h13.5A2.25 2.25 0 0021 18.75V16.5M7.5 12l4.5 4.5m0 0l4.5-4.5m-4.5 4.5V3"
                />
              </svg>
            )}
            <span>{isDownloadingPdf ? "PDF 생성 중..." : "PDF 다운로드"}</span>
          </button>
        </div>
      </div>

      {/* 메인 콘텐츠 - PDF 스타일 */}
      <div className="mx-auto pt-15 py-30 flex justify-center">
        <div className="flex gap-20 items-start relative">
          {/* 메인 콘텐츠 */}
          <div className="relative">
            <div
              key={currentPage.id}
              className="bg-grey-1 rounded-5 overflow-hidden animate-fadeInSlide h-[var(--size-892)] w-[var(--size-630)]"
              style={{ boxShadow: 'var(--shadow-jubo-page)' }}
            >
              <div className="h-full overflow-y-auto">
                {CurrentComponent ? (
                  <CurrentComponent data={issue} />
                ) : null}
              </div>
            </div>
          </div>

          {/* 오른쪽 썸네일 사이드바 (스크롤) */}
          <div className="relative rounded-3 bg-grey-2 h-[var(--size-892)] w-[var(--size-250)] p-10">
            <div
              ref={thumbScrollRef}
              className="jubo-thumb-scroll flex flex-col gap-6 overflow-y-auto h-full"
            >
              {PAGES.map((page, idx) => {
                const scale = 160 / 630;

                return (
                  <div key={page.id} className="shrink-0 flex flex-col gap-1.5">
                    <div
                      onClick={() => handlePageChange(idx)}
                      className={`relative rounded-3 overflow-hidden transition-all duration-300 cursor-pointer ${
                        idx === currentPageIndex
                          ? 'shadow-2xl'
                          : 'shadow-xl opacity-80'
                      }`}
                      style={{
                        width: 'var(--size-160)',
                        height: 'var(--size-225)',
                        backgroundColor: '#f5f5f5',
                      }}
                    >
                      {/* 축소된 페이지 미리보기 */}
                      <div
                        style={{
                          position: 'relative',
                          width: 'var(--size-630)',
                          height: 'var(--size-892)',
                          transformOrigin: 'top left',
                          transform: `scale(${scale})`,
                          pointerEvents: 'none',
                        }}
                      >
                        <page.Component data={issue} />
                      </div>
                    </div>
                    {/* 페이지 번호 */}
                    <span className="text-center pt-3 text-body-3 text-black">{idx + 1}</span>
                  </div>
                );
              })}
            </div>

            {/* 항상 보이는 커스텀 스크롤바 (OS 스크롤바는 유휴 상태에서 사라지므로 직접 그림) */}
            {thumbBar.height > 0 && (
              <div
                className="absolute right-1.5 w-1.5 rounded-full bg-bluegrey-1 pointer-events-none"
                style={{ top: thumbBar.top, height: thumbBar.height }}
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
