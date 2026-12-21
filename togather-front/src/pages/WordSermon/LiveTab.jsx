import { useState, useEffect } from "react";
import { useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getLiveScreen, extractYoutubeVideoId } from "@/services/sermonService";
import { getJuboWithSections } from "@/services/juboService";
import MemberNameLink from "@/components/common/MemberNameLink";

function YouTubeIcon({ className }) {
  return (
    <svg className={className} fill="currentColor" viewBox="0 0 24 24">
      <path d="M23.498 6.186a3.016 3.016 0 00-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 00.502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 002.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 002.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  );
}

function SermonInfoBlock({ sermon, juboOnClick }) {
  return (
    <div className="mt-4 md:mt-5">
      <div className="flex flex-wrap items-center gap-2 mb-2">
        {sermon.worshipType && (
          <span className="px-2 py-0.5 md:px-2.5 md:py-1 bg-blue-1 text-blue-7 text-body-6 md:text-body-5 font-medium rounded-full">
            {sermon.worshipType}
          </span>
        )}
        {sermon.sermonDate && (
          <span className="text-body-6 md:text-body-5 text-grey-5">{sermon.sermonDate}</span>
        )}
      </div>
      {/* 제목과 스마트 주보 보기 버튼을 같은 행에 둔다(모바일에서도 세로로 쌓이지 않게) */}
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex-1 min-w-0 text-caption md:text-sub-tit-3 font-bold text-bluegrey-9 leading-snug truncate">
          {sermon.title}
        </h2>
        {juboOnClick && <SmartJuboButton onClick={juboOnClick} />}
      </div>
      {(sermon.scripture || sermon.preacher) && (
        <div className="flex items-center gap-2 text-body-5 md:text-body-4 text-grey-6 mt-1.5">
          {sermon.scripture && <span className="text-primary font-medium">{sermon.scripture}</span>}
          {sermon.scripture && sermon.preacher && <span className="text-grey-4">·</span>}
          {sermon.preacher && (
            <span>
              <MemberNameLink memberId={sermon.preacherMemberId} name={sermon.preacher} />
            </span>
          )}
        </div>
      )}
    </div>
  );
}

// 방송 중일 때의 aspect-video 플레이어와 가로/세로 크기를 똑같이 맞춘다 — 상태가
// 바뀔 때마다 페이지 높이가 들쭉날쭉하지 않도록.
function NoServiceCard({ message = "현재 예정된 예배가 없습니다" }) {
  return (
    <div className="w-full aspect-video bg-grey-11 flex items-center justify-center rounded-2xl">
      <p className="text-body-5 md:text-body-3 font-medium text-grey-5">{message}</p>
    </div>
  );
}

function SmartJuboButton({ onClick }) {
  return (
    <button
      onClick={onClick}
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
  );
}

/** 주일예배(1부/2부 등)를 묶는 WorshipPane과 같은 기준(MobileJubo.jsx) — 요일 박힌 평일
 * 예배는 제외하고, 가장 이른 주일예배 하나의 핵심 순서만 간단히 보여준다. */
function cleanRole(role) {
  return (role ?? "").replace(/\s/g, "");
}
function findRoleEntry(order, name) {
  return order?.find((r) => cleanRole(r.role) === name);
}
const WEEKDAY_KEYWORDS = ["수요", "금요", "토요", "새벽"];
function isWeekdayService(label) {
  return WEEKDAY_KEYWORDS.some((kw) => (label ?? "").includes(kw));
}

/** 영상이 계속 재생되도록 모달은 오버레이일 뿐 영상 자체를 언마운트하지 않는다 —
 * 최신 발행 주보의 핵심 정보(주일예배 순서)만 간단히 보여주고, 전체 내용은 스마트
 * 주보 탭으로 이동해서 보게 한다. */
function JuboPreviewModal({ churchId, onClose, onNavigate }) {
  const { data: issue, loading } = useFetch(() => getJuboWithSections(churchId), [churchId], null);
  const mainService = (issue?.sections.worshipServices ?? []).find(
    (s) => !isWeekdayService(s.label),
  );
  const order = mainService ? (issue.sections.worshipOrder[mainService.label] ?? []) : [];
  const highlightRoles = [
    ["사회", findRoleEntry(order, "사회")],
    ["대표기도", findRoleEntry(order, "대표기도")],
    ["설교", findRoleEntry(order, "설교") ?? findRoleEntry(order, "말씀")],
  ];

  return (
    <div
      className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 px-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-lg max-h-[70vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 pt-6 pb-4 border-b border-bluegrey-3">
          <h3 className="text-sub-tit-4 font-bold text-grey-11">이번 주 주보</h3>
          <button
            onClick={onClose}
            aria-label="닫기"
            className="text-grey-5 hover:text-grey-9 text-xl leading-none"
          >
            ✕
          </button>
        </div>
        <div className="px-6 py-6">
          {loading ? (
            <div className="py-8 text-center text-body-4 text-grey-5">불러오는 중...</div>
          ) : !issue ? (
            <div className="py-8 text-center text-body-4 text-grey-5">발행된 주보가 없습니다.</div>
          ) : (
            <>
              <p className="text-body-5 text-grey-5 mb-1">
                {issue.issueNo} · {issue.dateLabel}
              </p>
              {mainService && (
                <div className="grid grid-cols-3 gap-px mt-3 border border-bluegrey-2 rounded-lg overflow-hidden">
                  {highlightRoles.map(([role, entry]) => (
                    <div key={role} className="px-2 py-3 text-center bg-bluegrey-1">
                      <span className="block text-caption text-grey-6">{role}</span>
                      <MemberNameLink
                        memberId={entry?.memberId}
                        name={entry?.name ?? "-"}
                        className="block text-body-4 font-bold text-grey-11 mt-0.5 hover:text-primary transition-colors"
                      />
                    </div>
                  ))}
                </div>
              )}
              <button
                onClick={onNavigate}
                className="mt-5 w-full py-2.5 rounded-xl bg-primary text-white text-body-4 font-semibold hover:bg-blue-8 transition-colors"
              >
                전체 주보 보기
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

export default function LiveTab() {
  const { church } = useChurch();
  const navigate = useNavigate();
  const channelUrl = church.social?.youtube;
  const [juboOpen, setJuboOpen] = useState(false);
  const [screen, setScreen] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let cancelled = false;

    async function load() {
      try {
        const data = await getLiveScreen(church.id);
        if (!cancelled) setScreen(data);
      } catch (err) {
        console.error("[LiveTab] 실시간 예배 화면 조회 실패:", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }
    void load();

    const interval = setInterval(load, 60_000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [church.id]);

  const status = loading && !screen ? "loading" : (screen?.state ?? "NONE");
  const liveVideoId = extractYoutubeVideoId(screen?.youtubeLiveUrl);

  return (
    <div className="max-w-[var(--size-1400)] mx-auto px-4 py-5 md:px-8 md:py-10">
      {status === "loading" && (
        <div className="w-full overflow-hidden bg-grey-2 animate-pulse aspect-video rounded-2xl" />
      )}

      {status === "LIVE" && (
        <section>
          <div className="relative w-full overflow-hidden bg-grey-11 shadow-xl aspect-video rounded-2xl">
            {liveVideoId ? (
              <iframe
                src={`https://www.youtube.com/embed/${liveVideoId}?autoplay=1`}
                title="실시간 예배 방송"
                className="w-full h-full"
                allow="accelerometer; autoplay; encrypted-media"
                allowFullScreen
              />
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center gap-4 rounded-2xl">
                <YouTubeIcon className="w-16 h-16 text-grey-5" />
                <p className="text-grey-5 text-body-3">실시간 영상 정보를 불러올 수 없습니다.</p>
                {channelUrl && (
                  <a
                    href={channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-5 py-2.5 rounded-full bg-red-600 text-white text-body-3 font-semibold hover:bg-red-700 transition-colors"
                  >
                    유튜브 채널에서 보기
                  </a>
                )}
              </div>
            )}
            <span className="absolute top-3 right-3 px-2.5 py-1 bg-red-500 text-white text-body-6 md:text-body-5 font-bold rounded-full">
              LIVE
            </span>
          </div>
          {screen.sermon && (
            <SermonInfoBlock
              sermon={screen.sermon}
              juboOnClick={screen.bulletinAvailable ? () => setJuboOpen(true) : null}
            />
          )}
        </section>
      )}

      {status === "BEFORE" && (
        <section>
          <div className="w-full aspect-video rounded-2xl bg-bluegrey-1 border border-bluegrey-3 flex flex-col items-center justify-center gap-3">
            <p className="text-sub-tit-4 font-semibold text-grey-7">잠시 후 예배가 시작됩니다</p>
          </div>
          {screen.sermon && (
            <SermonInfoBlock
              sermon={screen.sermon}
              juboOnClick={screen.bulletinAvailable ? () => setJuboOpen(true) : null}
            />
          )}
        </section>
      )}

      {status === "ENDED" && (
        <section>
          {liveVideoId ? (
            <>
              <div className="w-full overflow-hidden bg-grey-11 shadow-xl aspect-video rounded-2xl">
                <iframe
                  src={`https://www.youtube.com/embed/${liveVideoId}`}
                  title={screen.sermon?.title ?? "지난 예배"}
                  className="w-full h-full"
                  allowFullScreen
                />
              </div>
              {screen.sermon && (
                <SermonInfoBlock
                  sermon={screen.sermon}
                  juboOnClick={screen.bulletinAvailable ? () => setJuboOpen(true) : null}
                />
              )}
            </>
          ) : (
            <NoServiceCard message="다시보기 영상을 준비 중입니다" />
          )}
        </section>
      )}

      {status === "NONE" && (
        <section>
          <NoServiceCard />
        </section>
      )}

      {juboOpen && (
        <JuboPreviewModal
          churchId={church.id}
          onClose={() => setJuboOpen(false)}
          onNavigate={() => navigate("/주보")}
        />
      )}
    </div>
  );
}
