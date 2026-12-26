import { useState } from "react";
import { Link, useNavigate } from "react-router";
import { useChurch } from "@/contexts/ChurchContext";
import { useFetch } from "@/hooks/useFetch";
import { getJuboIssues } from "@/services/juboService";
import { getDaysInMonth, getFirstDayOfMonth, toDateKey, parseLocalDate } from "@/utils/date";
import WordTabBar from "@/components/word/WordTabBar";
import NumberedPagination from "@/components/common/NumberedPagination";
import { useJuboPdfDownload } from "@/components/jubo/useJuboPdfDownload";
import { resolveJuboVersion } from "@/components/jubo/juboVersions";
import SearchInput from "@/components/common/SearchInput";
import EmptyState from "@/components/common/EmptyState";

const PAGE_SIZE = 8;
const WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

/** 이전/당월/다음달을 합쳐 항상 6주(42칸) 그리드로 만든다 — 달마다 실제 주 수가
 * 달라 캘린더 높이가 오락가락하지 않도록 행 수를 고정한다. (Events.jsx와 동일 패턴) */
function buildCalendarCells(year, month) {
  const daysInMonth = getDaysInMonth(year, month);
  const firstDay = getFirstDayOfMonth(year, month);
  const daysInPrevMonth = getDaysInMonth(year, month - 1);
  const totalCells = 42;

  const cells = [];
  for (let i = 0; i < firstDay; i++) {
    cells.push({
      key: `prev-${i}`,
      day: daysInPrevMonth - firstDay + 1 + i,
      inMonth: false,
      dateStr: null,
    });
  }
  for (let day = 1; day <= daysInMonth; day++) {
    cells.push({ key: `cur-${day}`, day, inMonth: true, dateStr: toDateKey(year, month, day) });
  }
  let nextDay = 1;
  while (cells.length < totalCells) {
    cells.push({ key: `next-${nextDay}`, day: nextDay, inMonth: false, dateStr: null });
    nextDay++;
  }
  return cells;
}

function startOfWeek(date) {
  const d = new Date(date);
  d.setDate(d.getDate() - d.getDay());
  d.setHours(0, 0, 0, 0);
  return d;
}

export default function JuboList({ hideHeader = false }) {
  const { church } = useChurch();
  const navigate = useNavigate();
  const {
    data: issues,
    loading,
    error,
  } = useFetch(() => getJuboIssues(church.id), [church.id], []);
  const [query, setQuery] = useState("");
  const [page, setPage] = useState(1);
  // 목록에는 템플릿 버전이 다른 이슈가 섞여 있을 수 있어, 다운로드를 누른 이슈의
  // 버전에 맞는 printRows를 그때그때 다시 계산한다(Jubo.jsx는 이슈가 하나뿐이라
  // 고정값으로 넘기지만, 여기서는 매번 바뀔 수 있다).
  const [downloadingIssue, setDownloadingIssue] = useState(null);
  const { printRows } = resolveJuboVersion(church, downloadingIssue?.juboTemplateVersion);
  const { PrintArea, download: downloadPdf } = useJuboPdfDownload(printRows);

  function download(issue) {
    setDownloadingIssue(issue);
    downloadPdf(issue);
  }

  const filtered = (issues ?? []).filter(
    (issue) => (issue.sermonTitle ?? "").includes(query) || (issue.verse ?? "").includes(query),
  );
  const pageItems = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  return (
    <div>
      {!hideHeader && (
        <>
          <div className="relative h-[var(--size-150)] bg-blue-9 flex items-end overflow-hidden">
            <div className="absolute inset-0 bg-gradient-to-br from-blue-10/80 via-blue-9/60 to-blue-7/40" />
            <div className="relative max-w-[var(--size-1400)] mx-auto px-4 pb-6 md:px-8 md:pb-8 lg:px-12 xl:px-16 w-full">
              <h1 className="text-headline-4 font-bold text-white">예배·방송</h1>
            </div>
          </div>

          <WordTabBar />
        </>
      )}

      <div className="max-w-[var(--size-1400)] mx-auto px-4 py-5 md:py-10 md:px-8 lg:px-12 xl:px-16">
        <div className="flex items-center gap-2 md:gap-3 mb-5 md:mb-10">
          <SearchInput
            className="max-w-md flex-1"
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
            placeholder="설교 제목, 말씀 검색"
          />
          <div className="hidden md:block">
            <DateJumpPicker
              issues={issues ?? []}
              onSelectWeek={(issue) => navigate(`/주보?issue=${issue.id}`)}
            />
          </div>
        </div>

        {loading && (
          <div className="md:hidden flex flex-col animate-pulse">
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
              <div
                key={i}
                className="py-3.5 border-b border-bluegrey-2 last:border-b-0 flex items-center"
              >
                <div className="h-3.5 bg-grey-2 rounded w-2/5" />
              </div>
            ))}
          </div>
        )}
        {loading && (
          <div className="hidden md:block border-t border-b border-grey-3 mb-10 animate-pulse">
            {Array.from({ length: PAGE_SIZE }, (_, i) => (
              <div
                key={i}
                className="h-[var(--size-87)] border-b border-grey-3 last:border-b-0 px-6 flex items-center"
              >
                <div className="h-4 bg-grey-2 rounded w-2/5" />
              </div>
            ))}
          </div>
        )}

        {!loading && error && (
          <EmptyState
            message="데이터를 불러오지 못했습니다."
            className="min-h-60 md:min-h-[60vh]"
          />
        )}

        {!loading && !error && filtered.length === 0 && query && (
          <EmptyState
            message="검색 결과가 없습니다. 다른 검색어를 입력해 주세요."
            className="min-h-60 md:min-h-[60vh]"
          />
        )}

        {!loading && !error && filtered.length === 0 && !query && (
          <EmptyState message="등록된 주보가 없습니다." className="min-h-60 md:min-h-[60vh]" />
        )}

        {!loading && !error && filtered.length > 0 && (
          <>
            {/* 모바일: 한 줄짜리 리스트 — 예배 목록과 같은 톤 */}
            <div className="md:hidden flex flex-col mb-6">
              {pageItems.map((issue, idx) => (
                <div
                  key={issue.id}
                  role="button"
                  tabIndex={0}
                  onClick={() => void navigate(`/주보?issue=${issue.id}`)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      void navigate(`/주보?issue=${issue.id}`);
                    }
                  }}
                  className={`flex items-center gap-3 px-2 py-3.5 text-left cursor-pointer ${
                    idx < pageItems.length - 1 ? "border-b border-bluegrey-2" : ""
                  }`}
                >
                  <div className="flex-1 min-w-0">
                    <p className="text-body-5 font-bold text-grey-11 truncate">
                      {issue.sermonTitle?.trim() || `${issue.dateLabel} 주보`}
                    </p>
                    <p className="text-caption text-grey-6 mt-0.5">{issue.dateLabel}</p>
                  </div>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      download(issue);
                    }}
                    aria-label="PDF 다운로드"
                    className="shrink-0 flex items-center justify-center w-8 h-8 rounded-full border border-bluegrey-3 text-grey-7"
                  >
                    <svg
                      className="w-3.5 h-3.5"
                      fill="none"
                      stroke="currentColor"
                      strokeWidth="1.8"
                      viewBox="0 0 24 24"
                    >
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                      />
                    </svg>
                  </button>
                  <svg
                    className="w-4 h-4 shrink-0 text-grey-4"
                    fill="none"
                    stroke="currentColor"
                    strokeWidth="2"
                    viewBox="0 0 24 24"
                  >
                    <path strokeLinecap="round" strokeLinejoin="round" d="M9 6l6 6-6 6" />
                  </svg>
                </div>
              ))}
            </div>

            {/* 데스크톱: 테이블 */}
            <div className="hidden md:block border-t border-b border-grey-3 mb-8">
              {/* 테이블 헤더 */}
              <div className="grid grid-cols-[var(--grid-jubolist-row)] bg-grey-1 border-b border-grey-3 py-4 text-body-5 font-semibold text-grey-7">
                <span className="text-center">번호</span>
                <span className="text-center">제목</span>
                <span className="text-center">다운로드</span>
                <span className="text-center">일자</span>
              </div>

              {pageItems.map((issue, i) => (
                <div
                  key={issue.id}
                  className="grid grid-cols-[var(--grid-jubolist-row)] items-center border-b border-grey-3 last:border-b-0 hover:bg-bluegrey-2 transition-colors"
                >
                  <span className="text-center text-body-4 text-grey-6">
                    {(page - 1) * PAGE_SIZE + i + 1}
                  </span>
                  <Link
                    to={`/주보?issue=${issue.id}`}
                    className="flex items-center justify-center px-4 py-5 min-w-0"
                  >
                    <span className="truncate text-body-3 font-medium text-grey-10 hover:text-primary transition-colors">
                      {issue.sermonTitle?.trim() || `${issue.dateLabel} 주보`}
                    </span>
                  </Link>
                  <div className="flex justify-center">
                    <button
                      type="button"
                      onClick={() => download(issue)}
                      className="flex items-center gap-1.5 px-3 py-2 rounded-3xl border border-bluegrey-4 text-body-5 font-semibold text-grey-8 hover:border-blue-6 hover:bg-blue-6 hover:text-white transition-colors"
                    >
                      <svg
                        className="w-4 h-4"
                        fill="none"
                        stroke="currentColor"
                        strokeWidth="1.8"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M12 3v12m0 0l-4-4m4 4l4-4M4 17v2a2 2 0 002 2h12a2 2 0 002-2v-2"
                        />
                      </svg>
                      PDF
                    </button>
                  </div>
                  <span className="text-center text-body-5 text-grey-6">{issue.dateLabel}</span>
                </div>
              ))}
            </div>

            <NumberedPagination
              total={filtered.length}
              perPage={PAGE_SIZE}
              current={page}
              onChange={setPage}
            />
          </>
        )}
      </div>
      {PrintArea}
    </div>
  );
}

/** "날짜로 보기" 버튼 + 팝오버 캘린더 — 아무 날짜나 클릭하면 그 날짜가 속한 주(일~토)를
 * 선택하고, 그 주의 일요일 날짜로 발행된 주보가 있으면 바로 그 주보 상세로 이동한다. */
function DateJumpPicker({ issues, onSelectWeek }) {
  const [open, setOpen] = useState(false);
  const [calendarDate, setCalendarDate] = useState(() => new Date());
  const [selectedWeekStart, setSelectedWeekStart] = useState(null);
  const [selectedRowIndex, setSelectedRowIndex] = useState(null);
  const [notFound, setNotFound] = useState(false);

  const year = calendarDate.getFullYear();
  const month = calendarDate.getMonth();
  const cells = buildCalendarCells(year, month);
  const issueDateSet = new Set(issues.map((i) => i.date));

  function changeMonth(offset) {
    setCalendarDate(new Date(year, month + offset, 1));
    setSelectedWeekStart(null);
    setSelectedRowIndex(null);
    setNotFound(false);
  }

  function handleDayClick(dateStr, rowIndex) {
    const clicked = parseLocalDate(dateStr);
    const weekStart = startOfWeek(clicked);
    setSelectedWeekStart(weekStart);
    setSelectedRowIndex(rowIndex);
    const weekStartKey = toDateKey(
      weekStart.getFullYear(),
      weekStart.getMonth(),
      weekStart.getDate(),
    );
    const match = issues.find((i) => i.date === weekStartKey);
    if (match) {
      setNotFound(false);
      setOpen(false);
      onSelectWeek(match);
    } else {
      setNotFound(true);
    }
  }

  function isInSelectedWeek(dateStr) {
    if (!selectedWeekStart || !dateStr) return false;
    const diffDays = Math.round((parseLocalDate(dateStr) - selectedWeekStart) / 86_400_000);
    return diffDays >= 0 && diffDays < 7;
  }

  return (
    <div className="relative shrink-0">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        className="h-[var(--size-46)] flex items-center gap-2 px-5 rounded-xl border border-bluegrey-3 text-body-3 font-medium text-grey-8 hover:border-blue-5 hover:text-primary transition-colors"
      >
        <svg
          className="w-4 h-4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          viewBox="0 0 24 24"
        >
          <rect x="3" y="5" width="18" height="16" rx="2" />
          <path d="M3 10h18M8 3v4M16 3v4" strokeLinecap="round" />
        </svg>
        날짜로 보기
      </button>

      {open && (
        <>
          <div className="fixed inset-0 z-10" onClick={() => setOpen(false)} />
          <div className="absolute top-full right-0 mt-2 z-20 w-80 bg-white rounded-2xl border border-bluegrey-3 shadow-lg p-5">
            <div className="flex items-center justify-between mb-4">
              <button
                type="button"
                onClick={() => changeMonth(-1)}
                aria-label="이전 달"
                className="w-7 h-7 rounded-full flex items-center justify-center text-grey-7 hover:bg-bluegrey-1 transition-colors"
              >
                ‹
              </button>
              <span className="text-body-2 font-bold text-grey-11">
                {year}년 {month + 1}월
              </span>
              <button
                type="button"
                onClick={() => changeMonth(1)}
                aria-label="다음 달"
                className="w-7 h-7 rounded-full flex items-center justify-center text-grey-7 hover:bg-bluegrey-1 transition-colors"
              >
                ›
              </button>
            </div>

            <div className="grid grid-cols-7 mb-1">
              {WEEKDAYS.map((w, i) => (
                <span
                  key={w}
                  className={`text-center text-caption font-medium ${
                    i === 0 ? "text-red-400" : i === 6 ? "text-blue-6" : "text-grey-5"
                  }`}
                >
                  {w}
                </span>
              ))}
            </div>

            <div className="relative grid grid-cols-7 gap-y-1">
              {/* 선택한 주 전체를 한 덩어리로 잇는 알약 모양 배경 — 셀 하나하나가 아니라
                  주(週) 행 전체를 감싸도록 grid 위에 절대 위치로 겹쳐 그린다. */}
              {selectedRowIndex != null && (
                <div
                  className="absolute inset-x-0 rounded-full bg-blue-2 z-0"
                  style={{
                    top: `calc(${selectedRowIndex} * var(--size-40) + ${selectedRowIndex} * var(--size-5))`,
                    height: "var(--size-36)",
                  }}
                />
              )}
              {cells.map((c, i) => {
                const hasIssue = c.inMonth && issueDateSet.has(c.dateStr);
                const inSelectedWeek = c.inMonth && isInSelectedWeek(c.dateStr);
                if (!c.inMonth) {
                  return (
                    <div
                      key={c.key}
                      className="relative z-10 h-9 flex flex-col items-center justify-center gap-0.5 text-body-4 text-grey-3"
                    >
                      <span>{c.day}</span>
                      <span className="w-1 h-1 rounded-full invisible" />
                    </div>
                  );
                }
                return (
                  <button
                    key={c.key}
                    type="button"
                    onClick={() => handleDayClick(c.dateStr, Math.floor(i / 7))}
                    className={`relative z-10 h-9 flex flex-col items-center justify-center gap-0.5 rounded-full text-body-4 transition-colors ${
                      inSelectedWeek ? "text-primary font-bold" : "text-grey-9 hover:bg-bluegrey-1"
                    }`}
                  >
                    <span>{c.day}</span>
                    <span
                      className={`w-1 h-1 rounded-full ${hasIssue ? "bg-blue-6" : "invisible"}`}
                    />
                  </button>
                );
              })}
            </div>

            {notFound && (
              <p className="mt-3 text-caption text-grey-5 text-center">
                해당 주에 발행된 주보가 없습니다.
              </p>
            )}

            {selectedWeekStart && (
              <button
                type="button"
                onClick={() => {
                  setSelectedWeekStart(null);
                  setSelectedRowIndex(null);
                  setNotFound(false);
                }}
                className="mt-3 w-full text-center text-caption text-grey-6 hover:text-primary underline"
              >
                선택 초기화
              </button>
            )}
          </div>
        </>
      )}
    </div>
  );
}
