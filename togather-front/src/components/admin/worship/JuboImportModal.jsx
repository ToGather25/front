import { useState, useEffect, useMemo } from "react";
import { getJuboIssues, getJuboWithSections } from "@/services/juboService";
import { JUBO_NEAR_DAYS } from "@/utils/pendingWorship";
import { parseLocalDate } from "@/utils/date";
import { useToast } from "@/contexts/ToastContext";
import BubbleLoader from "@/components/common/BubbleLoader";
import MobilePageHeader from "@/components/common/MobilePageHeader";

const inputCls =
  "w-full border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";
const readonlyCls =
  "w-full rounded-xl bg-grey-1 px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-9";

/** WORSHIP_ORDER의 해당 예배 순서 중 "설교" 역할의 이름을 찾는다 — 못 찾으면 빈 문자열
 * (설교자는 추정이 틀리면 문제가 크므로, 못 찾으면 그냥 비워서 관리자가 직접 채우게 한다). */
function findPreacher(worshipOrder, worshipType) {
  const rows = worshipOrder?.[worshipType] ?? [];
  return rows.find((r) => r.role?.includes("설교"))?.name ?? "";
}

/**
 * "주보에서 가져오기" — 아직 어떤 설교에도 연결되지 않은 발행 주보 중 하나를 골라
 * 날짜·설교 제목·본문·(가능하면) 설교자를 읽기 전용으로 채우고, 유튜브 링크만 입력받는다.
 * prefill(등록 예정 탭에서 날짜/구분을 이미 알고 들어온 경우)이 있으면 그 날짜 근처
 * (±JUBO_NEAR_DAYS일) 주보만 보여주고 예배 구분도 고정한다.
 */
export default function JuboImportModal({
  churchId,
  sermons,
  serviceTypes,
  prefill,
  onClose,
  onImport,
  importing,
}) {
  const pushToast = useToast();
  const [issues, setIssues] = useState(null);
  const [selectedIssue, setSelectedIssue] = useState(null);
  const [sections, setSections] = useState(null);
  const [worshipType, setWorshipType] = useState(prefill?.worshipType ?? "");
  const [youtubeVideoId, setYoutubeVideoId] = useState("");

  const linkedJuboIds = useMemo(
    () => new Set(sermons.filter((s) => s.juboId).map((s) => s.juboId)),
    [sermons],
  );

  useEffect(() => {
    let cancelled = false;
    getJuboIssues(churchId)
      .then((all) => {
        if (cancelled) return;
        let candidates = all.filter((j) => !linkedJuboIds.has(j.id));
        if (prefill?.date) {
          const target = parseLocalDate(prefill.date);
          candidates = candidates.filter((j) => {
            const d = parseLocalDate(j.date);
            return d && Math.abs(d - target) <= JUBO_NEAR_DAYS * 86400000;
          });
        }
        setIssues(candidates);
        if (candidates.length === 1) setSelectedIssue(candidates[0]);
      })
      .catch(() => {
        if (cancelled) return;
        setIssues([]);
        pushToast("주보 목록을 불러오지 못했습니다.", "error");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churchId]);

  useEffect(() => {
    if (!selectedIssue) return;
    let cancelled = false;
    setSections(null);
    getJuboWithSections(churchId, selectedIssue.id)
      .then((detail) => {
        if (!cancelled) setSections(detail?.sections ?? null);
      })
      .catch(() => {
        if (cancelled) return;
        setSections({});
        pushToast("예배 순서를 불러오지 못했습니다.", "error");
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [churchId, selectedIssue]);

  const serviceLabels = sections?.worshipServices
    ?.map((s) => s.label)
    .filter(Boolean);
  const labelOptions = serviceLabels?.length ? serviceLabels : serviceTypes;

  function handleSubmit() {
    if (!selectedIssue || !worshipType) return;
    onImport({
      sermonDate: prefill?.date ?? selectedIssue.date,
      worshipType,
      title: selectedIssue.sermonTitle ?? "",
      preacher: findPreacher(sections?.worshipOrder, worshipType),
      scripture: selectedIssue.verse ?? "",
      youtubeVideoId,
      juboId: selectedIssue.id,
    });
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center"
      style={{ background: "rgba(0,0,0,.45)" }}
      onClick={onClose}
    >
      <div
        className="bg-white w-full h-full md:h-auto rounded-none md:rounded-2xl md:p-8 md:w-[100vw] md:max-w-[var(--size-640)] md:min-h-[560px] md:max-h-[100vh] overflow-y-auto shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <MobilePageHeader
          title="주보에서 가져오기"
          onBack={onClose}
          showMenuButton={false}
          className="md:hidden"
        />
        <h3 className="hidden md:block mb-6 text-sub-tit-4 font-bold text-grey-11">
          주보에서 가져오기
        </h3>

        <div className="px-5 pb-5 md:p-0">
          {!selectedIssue ? (
            issues === null ? (
              <div className="flex justify-center py-8">
                <BubbleLoader size="sm" />
              </div>
            ) : issues.length === 0 ? (
              <p className="text-body-5 text-grey-5 py-4">
                가져올 수 있는 주보가 없습니다.
              </p>
            ) : (
              <div className="flex flex-col gap-2">
                {issues.map((j) => (
                  <button
                    key={j.id}
                    type="button"
                    onClick={() => setSelectedIssue(j)}
                    className="flex items-center justify-between px-4 py-3 rounded-xl border border-grey-2 hover:border-primary text-left transition-colors"
                  >
                    <span className="text-body-4 font-semibold text-grey-10">
                      {j.issueNo}
                    </span>
                    <span className="text-body-5 text-grey-6">
                      {j.dateLabel}
                    </span>
                  </button>
                ))}
              </div>
            )
          ) : (
            <div className="flex flex-col gap-4">
              <div>
                <label className={labelCls}>날짜</label>
                <p className={readonlyCls}>
                  {prefill?.date ?? selectedIssue.date}
                </p>
              </div>
              <div>
                <label className={labelCls}>예배 구분</label>
                {prefill?.worshipType ? (
                  <p className={readonlyCls}>{worshipType}</p>
                ) : (
                  <select
                    aria-label="예배 구분"
                    className={`${inputCls} bg-white`}
                    value={worshipType}
                    onChange={(e) => setWorshipType(e.target.value)}
                  >
                    <option value="">선택해 주세요</option>
                    {labelOptions.map((l) => (
                      <option key={l}>{l}</option>
                    ))}
                  </select>
                )}
              </div>
              <div>
                <label className={labelCls}>설교 제목</label>
                <p className={readonlyCls}>
                  {selectedIssue.sermonTitle || "(주보에 제목 없음)"}
                </p>
              </div>
              <div>
                <label className={labelCls}>본문</label>
                <p className={readonlyCls}>
                  {selectedIssue.verse || "(주보에 본문 없음)"}
                </p>
              </div>
              <div>
                <label className={labelCls}>설교자</label>
                <p className={readonlyCls}>
                  {!sections
                    ? "불러오는 중..."
                    : findPreacher(sections.worshipOrder, worshipType) ||
                      "(예배 순서에서 찾지 못함)"}
                </p>
              </div>
              <div>
                <label className={labelCls}>유튜브 영상 ID</label>
                <input
                  className={inputCls}
                  placeholder="watch?v= 뒤의 코드"
                  value={youtubeVideoId}
                  onChange={(e) => setYoutubeVideoId(e.target.value)}
                />
              </div>
            </div>
          )}

          <div className="flex gap-3 justify-end mt-7">
            <button
              onClick={onClose}
              disabled={importing}
              className="px-6 py-2.5 rounded-xl border border-grey-3 text-body-5 md:text-body-4 text-grey-7 hover:bg-grey-1 transition-colors disabled:opacity-50"
            >
              취소
            </button>
            {selectedIssue && (
              <button
                onClick={handleSubmit}
                disabled={importing || !worshipType}
                className="px-6 py-2.5 rounded-xl bg-primary text-white text-body-5 md:text-body-4 font-semibold hover:bg-blue-8 transition-colors disabled:opacity-50"
              >
                {importing ? "등록 중..." : "등록"}
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
