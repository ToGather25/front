import { useMemo, useState } from "react";
import { useNavigate } from "react-router";
import { OT, NT, BOOK_MAP } from "@/config/bible.config";
import EmptyState from "@/components/common/EmptyState";
import bibleData from "@/data/bible.json";
import IcoSettings from "@/assets/web-icon/admin-settings-white.svg";

function getChapters(bookAbbr) {
  const re = new RegExp(`^${bookAbbr}(\\d+):\\d+$`);
  const set = new Set();
  for (const key of Object.keys(bibleData)) {
    const m = key.match(re);
    if (m) set.add(Number(m[1]));
  }
  return [...set].sort((a, b) => a - b);
}

function getVerses(bookAbbr, chapter) {
  const re = new RegExp(`^${bookAbbr}${chapter}:(\\d+)$`);
  const arr = [];
  for (const key of Object.keys(bibleData)) {
    const m = key.match(re);
    if (m) arr.push(Number(m[1]));
  }
  return arr.sort((a, b) => a - b);
}

// 서버의 완료 기록(book은 약어, 읽기는 verse=0이 "그 장 전체 완료")으로부터 책별
// 진행률(%)을 계산한다 — 읽기는 장 단위, 쓰기는 절 단위로 완료를 센다.
function computeBookProgress(mode, completed) {
  const doneChapters = {}; // 읽기: abbr -> Set(chapter)
  const doneVerseCount = {}; // 쓰기: abbr -> 완료한 절 개수
  for (const c of completed) {
    if (mode === "read") {
      if (!c.verse) (doneChapters[c.book] ??= new Set()).add(c.chapter);
    } else {
      doneVerseCount[c.book] = (doneVerseCount[c.book] ?? 0) + 1;
    }
  }
  const progress = {};
  for (const abbr of [...OT, ...NT]) {
    if (mode === "read") {
      const total = getChapters(abbr).length;
      progress[abbr] = total ? Math.round(((doneChapters[abbr]?.size ?? 0) / total) * 100) : 0;
    } else {
      const total = VERSE_COUNT[abbr] ?? 0;
      progress[abbr] = total ? Math.round(((doneVerseCount[abbr] ?? 0) / total) * 100) : 0;
    }
  }
  return progress;
}

// 성경 권별 절 수 (개역개정 기준)
const VERSE_COUNT = {
  창: 1533,
  출: 1213,
  레: 859,
  민: 1288,
  신: 959,
  수: 658,
  삿: 618,
  룻: 85,
  삼상: 810,
  삼하: 695,
  왕상: 816,
  왕하: 719,
  대상: 942,
  대하: 822,
  스: 280,
  느: 406,
  에: 167,
  욥: 1070,
  시: 2461,
  잠: 915,
  전: 222,
  아: 117,
  사: 1292,
  렘: 1364,
  애: 154,
  겔: 1273,
  단: 357,
  호: 197,
  욜: 73,
  암: 146,
  옵: 21,
  욘: 48,
  미: 105,
  나: 47,
  합: 56,
  습: 53,
  학: 38,
  슥: 211,
  말: 55,
  마: 1071,
  막: 678,
  눅: 1151,
  요: 879,
  행: 1007,
  롬: 433,
  고전: 437,
  고후: 257,
  갈: 149,
  엡: 155,
  빌: 104,
  골: 95,
  살전: 89,
  살후: 47,
  딤전: 113,
  딤후: 83,
  딛: 46,
  몬: 25,
  히: 303,
  약: 108,
  벧전: 105,
  벧후: 61,
  요일: 105,
  요이: 13,
  요삼: 14,
  유: 25,
  계: 404,
};

function GoalModal({ initialBooks = [], saving, onClose, onSave }) {
  const allBooks = [...OT, ...NT];
  const [selected, setSelected] = useState(new Set(initialBooks));
  const now = new Date();
  const label = `${now.getFullYear()}년 ${now.getMonth() + 1}월 목표 설정`;

  const toggle = (abbr) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(abbr)) {
        next.delete(abbr);
      } else {
        next.add(abbr);
      }
      return next;
    });

  const totalVerses = [...selected].reduce((s, a) => s + (VERSE_COUNT[a] ?? 0), 0);

  const allOTSelected = OT.every((a) => selected.has(a));
  const allNTSelected = NT.every((a) => selected.has(a));
  const allSelected = allBooks.every((a) => selected.has(a));

  const toggleGroup = (books, allChecked) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (allChecked) {
        books.forEach((a) => next.delete(a));
      } else {
        books.forEach((a) => next.add(a));
      }
      return next;
    });

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[85vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* 헤더 */}
        <div className="flex items-center justify-between px-7 py-4 border-b border-bluegrey-3 shrink-0">
          <div>
            <h3 className="text-sub-tit-5 font-bold text-grey-11">{label}</h3>
            <p className="text-body-5 text-grey-5 mt-0.5">이번 달에 읽을 성경 권을 선택해 주세요</p>
          </div>
          <button onClick={onClose} className="text-grey-5 hover:text-grey-9 text-xl leading-none">
            ✕
          </button>
        </div>

        {/* 목표 절 수 + 전체 선택 */}
        <div className="px-7 py-3 bg-blue-1 border-b border-blue-2 shrink-0 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <span className="text-body-5 text-blue-7">이번 달 목표 구절 수</span>
            <span className="text-sub-tit-5 font-bold text-primary">
              {totalVerses > 0 ? totalVerses.toLocaleString() + "절" : "—"}
            </span>
          </div>
          <button
            onClick={() => toggleGroup(allBooks, allSelected)}
            className={`text-body-5 px-3 py-1 rounded-full border transition-colors ${
              allSelected
                ? "bg-primary border-primary text-white"
                : "border-blue-4 text-blue-6 hover:bg-blue-1"
            }`}
          >
            {allSelected ? "전체 해제" : "전체 선택"}
          </button>
        </div>

        {/* 성경 바둑판 */}
        <div className="overflow-y-auto px-7 py-5 flex-1">
          {/* 구약 */}
          <div className="flex items-center justify-between mb-3">
            <p className="text-body-5 font-semibold text-grey-8">구약</p>
            <button
              onClick={() => toggleGroup(OT, allOTSelected)}
              className="text-body-5 text-blue-6 hover:text-blue-8 transition-colors"
            >
              {allOTSelected ? "구약 해제" : "구약 전체"}
            </button>
          </div>
          <div className="grid grid-cols-7 gap-2 mb-6">
            {OT.map((abbr) => (
              <button
                key={abbr}
                onClick={() => toggle(abbr)}
                className={`py-2 rounded-lg text-body-5 font-medium border transition-all ${
                  selected.has(abbr)
                    ? "bg-primary border-primary text-white"
                    : "border-bluegrey-3 text-grey-8 hover:border-blue-4 hover:bg-blue-1"
                }`}
              >
                {abbr}
              </button>
            ))}
          </div>

          {/* 신약 */}
          <div className="flex items-center justify-between mb-3">
            <p className="text-body-5 font-semibold text-grey-8">신약</p>
            <button
              onClick={() => toggleGroup(NT, allNTSelected)}
              className="text-body-5 text-blue-6 hover:text-blue-8 transition-colors"
            >
              {allNTSelected ? "신약 해제" : "신약 전체"}
            </button>
          </div>
          <div className="grid grid-cols-7 gap-2">
            {NT.map((abbr) => (
              <button
                key={abbr}
                onClick={() => toggle(abbr)}
                className={`py-2 rounded-lg text-body-5 font-medium border transition-all ${
                  selected.has(abbr)
                    ? "bg-primary border-primary text-white"
                    : "border-bluegrey-3 text-grey-8 hover:border-blue-4 hover:bg-blue-1"
                }`}
              >
                {abbr}
              </button>
            ))}
          </div>
        </div>

        {/* 하단 버튼 */}
        <div className="flex items-center gap-3 px-7 py-4 border-t border-bluegrey-3 shrink-0">
          <span className="text-body-5 text-grey-5 flex-1">
            {selected.size > 0 ? `${selected.size}권 선택됨` : ""}
          </span>
          <button
            onClick={onClose}
            className="px-6 py-2.5 border border-bluegrey-3 rounded-xl text-body-5 text-grey-8 hover:bg-bluegrey-1 transition-colors"
          >
            취소
          </button>
          <button
            onClick={() => onSave([...selected])}
            disabled={selected.size === 0 || saving}
            className="px-6 py-2.5 bg-primary text-white rounded-xl text-body-5 font-semibold hover:bg-blue-7 transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            {saving ? "저장 중..." : "설정 완료"}
          </button>
        </div>
      </div>
    </div>
  );
}

function GoalBanner({ totalPct, monthGoalPct, goal, onSaveGoal }) {
  const [modalOpen, setModalOpen] = useState(false);
  const [saving, setSaving] = useState(false);

  async function handleSave(books) {
    setSaving(true);
    try {
      await onSaveGoal(books);
      setModalOpen(false);
    } catch (err) {
      console.error("[BibleStatusView] 목표 설정 실패:", err);
    } finally {
      setSaving(false);
    }
  }

  return (
    <>
      {/* 2열 가로 배치 */}
      <div className="mb-5 grid grid-cols-2 gap-4">
        {/* 전체 완독률 */}
        <div className="border border-bluegrey-3 rounded-2xl p-3 md:px-5 md:py-4">
          <p className="text-body-5 text-grey-6 mb-2.5">전체 완독률</p>
          <p className="text-sub-tit-4 md:text-sub-tit-3 font-bold text-grey-11 mb-3">{totalPct}%</p>
          <div className="h-1.5 bg-grey-3 rounded-full overflow-hidden">
            <div
              className="h-full bg-blue-7 rounded-full transition-all duration-500"
              style={{ width: `${totalPct}%` }}
            />
          </div>
        </div>

        {/* 이번 달 목표 */}
        <div className="border border-bluegrey-3 rounded-2xl p-3 md:px-5 md:py-4">
          <div className="flex items-center justify-between mb-2">
            <p className="text-body-5 text-grey-6">이번 달 목표</p>
            <button
              type="button"
              onClick={() => setModalOpen(true)}
              aria-label={goal ? "목표 수정" : "목표 설정"}
              className="w-5 h-5 rounded-full bg-primary flex items-center justify-center shrink-0 hover:bg-blue-8 transition-colors"
            >
              <img src={IcoSettings} className="w-3 h-3" alt="" />
            </button>
          </div>
          <p className="text-sub-tit-4 md:text-sub-tit-3 font-bold text-grey-11 mb-3">
            {(goal?.totalVerses ?? 0).toLocaleString()}절
          </p>
          {goal ? (
            <>
              <div className="h-1.5 bg-grey-3 rounded-full overflow-hidden">
                <div
                  className="h-full bg-blue-5 rounded-full transition-all duration-500"
                  style={{ width: `${monthGoalPct}%` }}
                />
              </div>
              <p className="text-body-5 text-grey-5 mt-2">
                {goal.achievedVerses.toLocaleString()} / {goal.totalVerses.toLocaleString()}절
              </p>
            </>
          ) : (
            <div className="h-1.5 bg-grey-3 rounded-full overflow-hidden w-full">
              <div className="h-full w-0" />
            </div>
          )}
        </div>
      </div>

      {modalOpen && (
        <GoalModal
          initialBooks={goal?.books}
          saving={saving}
          onClose={() => setModalOpen(false)}
          onSave={handleSave}
        />
      )}
    </>
  );
}

// 오늘(또는 오늘 아직 안 읽었다면 어제)부터 거슬러 올라가며 끊기지 않고 읽은
// 날짜 수를 센다 — 표시 중인 달이 실제 이번 달이 아니면 "현재 연속" 자체를
// 판단할 근거가 없으므로 0을 반환한다. readDates(status.activeDates, 실API)는
// 해당 월 범위로만 조회되므로(GET /bible/{mode}/status) 이전 달로 이어지는
// 연속은 계산하지 못한다 — 달 경계를 넘는 연속을 보여주려면 백엔드가 월 경계를
// 넘는 날짜까지 반환하도록 바뀌어야 한다.
function computeStreakDays(readDates, yr, mo) {
  const today = new Date();
  if (yr !== today.getFullYear() || mo !== today.getMonth()) return 0;

  const readSet = new Set(readDates);
  const todayDate = today.getDate();
  let day = readSet.has(todayDate) ? todayDate : todayDate - 1;
  let streak = 0;
  while (day >= 1 && readSet.has(day)) {
    streak++;
    day--;
  }
  return streak;
}

function StreakCalendar({ readDates = [], calDate, setCalDate, mode }) {
  const yr = calDate.getFullYear(),
    mo = calDate.getMonth();
  const streakDays = computeStreakDays(readDates, yr, mo);
  const dim = new Date(yr, mo + 1, 0).getDate();
  const offset = (() => {
    const d = new Date(yr, mo, 1).getDay();
    return d === 0 ? 6 : d - 1;
  })();
  const cells = [...Array(offset).fill(null), ...Array.from({ length: dim }, (_, i) => i + 1)];
  const weeks = Array.from({ length: 6 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
  const today = new Date();
  const isThisMonth = yr === today.getFullYear() && mo === today.getMonth();
  const readSet = new Set(readDates);

  const isRead = (d) => d && readSet.has(d);
  const hasLeft = (d, weekArr, di) => di > 0 && isRead(weekArr[di - 1]);
  const hasRight = (d, weekArr, di) => di < 6 && isRead(weekArr[di + 1]);

  return (
    <div className="border border-bluegrey-3 rounded-2xl p-4 md:p-6">
      <div className="flex items-center justify-between mb-8">
        <div className="flex items-baseline gap-2">
          <p className="text-body-4 font-bold text-grey-11">{yr}년 {mo + 1}월</p>
          {streakDays > 0 && (
            <p className="text-body-5 text-grey-5">
              {streakDays}일 연속 {mode === "write" ? "쓰기중" : "읽기중"}!
            </p>
          )}
        </div>
        <div className="flex items-center gap-1">
          {!isThisMonth && (
            <button
              onClick={() => setCalDate(new Date())}
              className="px-2 py-0.5 text-caption-smaller text-blue-7 border border-blue-4 rounded-full hover:bg-blue-1 transition-colors mr-1"
            >
              오늘
            </button>
          )}
          <button
            onClick={() => setCalDate(new Date(yr, mo - 1, 1))}
            className="w-6 h-6 flex items-center justify-center text-grey-5 hover:text-grey-9 rounded"
          >
            ‹
          </button>
          <button
            onClick={() => setCalDate(new Date(yr, mo + 1, 1))}
            className="w-6 h-6 flex items-center justify-center text-grey-5 hover:text-grey-9 rounded"
          >
            ›
          </button>
        </div>
      </div>
      <div className="grid grid-cols-7 text-center mb-1">
        {["월", "화", "수", "목", "금", "토", "일"].map((d) => (
          <span key={d} className="text-caption-smaller text-grey-5 font-medium pb-1">
            {d}
          </span>
        ))}
      </div>
      <div className="flex flex-col gap-1.5">
        {weeks.map((week, wi) => (
          <div key={wi} className="grid grid-cols-7">
            {[...Array(7)].map((_, di) => {
              const d = week[di];
              const read = isRead(d);
              const left = read && hasLeft(d, week, di);
              const right = read && hasRight(d, week, di);
              const isToday = isThisMonth && d === today.getDate();
              return (
                <div key={di} className="flex items-center justify-center h-12 relative">
                  {/* 연속 이음새 배경 */}
                  {read && left && (
                    <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1/2 h-6 bg-blue-2" />
                  )}
                  {read && right && (
                    <div className="absolute right-0 top-1/2 -translate-y-1/2 w-1/2 h-6 bg-blue-2" />
                  )}
                  {/* 날짜 원 */}
                  <span
                    className={`relative z-10 w-8 h-8 flex items-center justify-center text-body-5 font-medium rounded-full transition-colors ${
                      read
                        ? "bg-blue-7 text-white"
                        : isToday
                          ? "border border-blue-5 text-blue-7"
                          : d
                            ? "text-grey-8"
                            : ""
                    }`}
                  >
                    {d ?? ""}
                  </span>
                </div>
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}

// 책 하나를 탭했을 때 그 책의 장별(절 단위 진행 포함) 완료 현황을 보여주는 팝업 —
// 어떤 장을 아직 안 읽었는지/안 썼는지 확인하고 바로 그 장으로 이동할 수 있다.
function BookDetailModal({ abbr, mode, completed, navigate, onClose }) {
  const bookName = BOOK_MAP[abbr];
  const chapterUnit = bookName === "시편" ? "편" : "장";
  const chapters = useMemo(() => getChapters(abbr), [abbr]);

  const chapterDone = useMemo(() => {
    const set = new Set();
    completed.forEach((c) => {
      if (c.book === abbr && !c.verse) set.add(c.chapter);
    });
    return set;
  }, [completed, abbr]);

  const verseDoneCount = useMemo(() => {
    const map = {};
    completed.forEach((c) => {
      if (c.book === abbr && c.verse) map[c.chapter] = (map[c.chapter] ?? 0) + 1;
    });
    return map;
  }, [completed, abbr]);

  const isChapterDone = (c) => {
    if (mode === "read") return chapterDone.has(c);
    const total = getVerses(abbr, c).length;
    return total > 0 && (verseDoneCount[c] ?? 0) >= total;
  };
  const doneCount = chapters.filter(isChapterDone).length;

  // 쓰기는 절을 순서대로만 완료할 수 있어 완료한 절 수 = 이어서 써야 할 절 번호-1이다 —
  // 그 장에서 마지막으로 쓰던(또는 아직 하나도 안 썼으면 1절) 위치로 바로 연다. 읽기는
  // 체크 순서가 자유로워 "마지막 위치" 자체가 없으므로 항상 장 전체 화면을 보여준다.
  function goToChapter(chapter) {
    const total = getVerses(abbr, chapter).length;
    const verse = mode === "write" ? Math.min((verseDoneCount[chapter] ?? 0) + 1, total || 1) : 1;
    navigate(mode === "write" ? "/말씀/쓰기" : "/말씀/읽기", {
      state: { book: bookName, chapter, verse },
    });
    onClose();
  }

  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-4"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-2xl w-full max-w-md max-h-[70vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-6 py-4 border-b border-bluegrey-3 shrink-0">
          <div>
            <h3 className="text-sub-tit-5 font-bold text-grey-11">{bookName}</h3>
            <p className="text-body-5 text-grey-5 mt-0.5">
              {doneCount} / {chapters.length}
              {chapterUnit} 완료
            </p>
          </div>
          <button onClick={onClose} className="text-grey-5 hover:text-grey-9 text-xl leading-none">
            ✕
          </button>
        </div>
        <div className="overflow-y-auto px-6 py-5 flex-1">
          <div className="grid grid-cols-5 gap-2">
            {chapters.map((c) => {
              const total = getVerses(abbr, c).length;
              const done = isChapterDone(c);
              return (
                <button
                  key={c}
                  onClick={() => goToChapter(c)}
                  className={`aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 border transition-all hover:shadow-md ${
                    done
                      ? "bg-blue-7 border-blue-7 text-white"
                      : "bg-white border-bluegrey-3 text-grey-7 hover:border-blue-3"
                  }`}
                >
                  <span className="text-body-5 font-bold leading-none">
                    {c}
                    {chapterUnit}
                  </span>
                  <span className="text-caption-smaller leading-none opacity-70">
                    {verseDoneCount[c] ?? 0}/{total}절
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}

function BibleProgress({ bookProgress, completed = [], bookTab, setBookTab, navigate, mode }) {
  const [viewMode, setViewMode] = useState("list");
  const [startIdx, setStartIdx] = useState(0);
  const [detailAbbr, setDetailAbbr] = useState(null);

  const PAGE = viewMode === "grid" ? 39 : 10;
  const allBooks = [...OT, ...NT];
  const listBooks =
    bookTab === "OT"
      ? OT
      : bookTab === "NT"
        ? NT
        : allBooks.filter((a) => (bookProgress[a] ?? 0) > 0 && (bookProgress[a] ?? 0) < 100);

  const handleTab = (key) => {
    setBookTab(key);
    setStartIdx(0);
  };
  // 뷰 모드 바뀌면 인덱스 초기화
  const handleViewMode = (v) => {
    setViewMode(v);
    setStartIdx(0);
  };
  const visibleBooks = listBooks.slice(startIdx, startIdx + PAGE);
  const canUp = startIdx > 0;
  const canDown = startIdx + PAGE < listBooks.length;

  return (
    <div className="flex flex-col gap-3">
      <div className="flex items-center justify-between gap-2 flex-wrap">
        <div className="flex gap-1.5">
          {[
            ["OT", "구약"],
            ["NT", "신약"],
            ["exclude", "완료 제외"],
          ].map(([key, label]) => (
            <button
              key={key}
              onClick={() => handleTab(key)}
              className={`px-3 py-1 rounded-lg text-body-5 border transition-colors ${bookTab === key ? "border-grey-9 text-grey-9 font-semibold" : "border-bluegrey-3 text-grey-6 hover:border-grey-6"}`}
            >
              {label}
            </button>
          ))}
        </div>
        <div className="flex items-center gap-1.5">
          <button
            onClick={() => setStartIdx((i) => Math.max(0, i - PAGE))}
            disabled={!canUp}
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors ${canUp ? "border-blue-7 text-blue-7 hover:bg-blue-1" : "border-grey-3 text-grey-4 cursor-not-allowed"}`}
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M5 15l7-7 7 7" />
            </svg>
          </button>
          <button
            onClick={() =>
              setStartIdx((i) => Math.min(Math.max(0, listBooks.length - PAGE), i + PAGE))
            }
            disabled={!canDown}
            className={`w-7 h-7 rounded-full border flex items-center justify-center transition-colors ${canDown ? "border-blue-7 text-blue-7 hover:bg-blue-1" : "border-grey-3 text-grey-4 cursor-not-allowed"}`}
          >
            <svg
              className="w-3.5 h-3.5"
              fill="none"
              stroke="currentColor"
              strokeWidth="2.2"
              viewBox="0 0 24 24"
            >
              <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
            </svg>
          </button>
          <div className="flex border border-bluegrey-3 rounded-lg overflow-hidden">
            <button
              onClick={() => handleViewMode("list")}
              className={`px-2.5 py-1 transition-colors ${viewMode === "list" ? "bg-blue-7 text-white" : "text-grey-6 hover:bg-bluegrey-1"}`}
              title="리스트 형태 (10권)"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M3 4h18v2H3V4zm0 7h18v2H3v-2zm0 7h18v2H3v-2z" />
              </svg>
            </button>
            <button
              onClick={() => handleViewMode("grid")}
              className={`px-2.5 py-1 transition-colors ${viewMode === "grid" ? "bg-blue-7 text-white" : "text-grey-6 hover:bg-bluegrey-1"}`}
              title="바둑판 형태 (20권)"
            >
              <svg className="w-3.5 h-3.5" fill="currentColor" viewBox="0 0 24 24">
                <path d="M3 3h8v8H3V3zm0 10h8v8H3v-8zm10-10h8v8h-8V3zm0 10h8v8h-8v-8z" />
              </svg>
            </button>
          </div>
        </div>
      </div>

      {listBooks.length === 0 ? (
        <EmptyState
          message={bookTab === "exclude" ? "완료되지 않은 성경이 없습니다" : "데이터가 없습니다"}
          className="border-none"
        />
      ) : viewMode === "list" ? (
        <div className="flex flex-col gap-2">
          {visibleBooks.map((abbr) => {
            const pct = bookProgress[abbr] ?? 0;
            return (
              <button
                key={abbr}
                onClick={() => setDetailAbbr(abbr)}
                className="flex items-center gap-3 px-3 py-2.5 rounded-xl border border-bluegrey-3 hover:border-blue-4 hover:bg-blue-1 transition-all text-left group"
              >
                <div className="flex-1 min-w-0">
                  <div className="flex items-center justify-between mb-1">
                    <span className="text-body-5 font-medium text-grey-9 group-hover:text-primary transition-colors">
                      {BOOK_MAP[abbr]}
                    </span>
                    <span className="text-body-5 text-grey-5">{pct}%</span>
                  </div>
                  <div className="h-1.5 bg-grey-2 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-blue-5 rounded-full transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
                {pct === 100 && (
                  <svg
                    className="w-4 h-4 text-blue-7 shrink-0"
                    fill="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      fillRule="evenodd"
                      d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z"
                      clipRule="evenodd"
                    />
                  </svg>
                )}
              </button>
            );
          })}
        </div>
      ) : (
        <div className="grid grid-cols-7 gap-1.5">
          {visibleBooks.map((abbr) => {
            const pct = bookProgress[abbr] ?? 0;
            const done = pct === 100;
            return (
              <button
                key={abbr}
                onClick={() => setDetailAbbr(abbr)}
                className={`aspect-square rounded-lg flex flex-col items-center justify-center gap-0.5 border transition-all hover:shadow-md ${
                  done
                    ? "bg-blue-7 border-blue-7 text-white"
                    : pct > 0
                      ? "bg-blue-1 border-blue-3 text-blue-8"
                      : "bg-white border-bluegrey-3 text-grey-7 hover:border-blue-3"
                }`}
              >
                <span className="text-body-5 font-bold leading-none">{abbr}</span>
                {pct > 0 && <span className="text-caption-smaller leading-none opacity-70">{pct}%</span>}
              </button>
            );
          })}
        </div>
      )}

      {listBooks.length > PAGE && (
        <p className="text-body-5 text-grey-5 text-center">
          {startIdx + 1}–{Math.min(startIdx + PAGE, listBooks.length)} / {listBooks.length}권
        </p>
      )}

      {detailAbbr && (
        <BookDetailModal
          abbr={detailAbbr}
          mode={mode}
          completed={completed}
          navigate={navigate}
          onClose={() => setDetailAbbr(null)}
        />
      )}
    </div>
  );
}

export default function BibleStatusView({
  completed = [],
  config = {},
  mode = "read",
  status,
  onSaveGoal,
}) {
  const navigate = useNavigate();
  const [bookTab, setBookTab] = useState("OT");
  const [calDate, setCalDate] = useState(new Date());

  const bookProgress = useMemo(() => computeBookProgress(mode, completed), [mode, completed]);

  const totalPct = status?.totalPct ?? 0;
  const monthGoalPct = status?.monthGoalPct ?? 0;
  const stats = status?.statistics;

  const statCards = [
    {
      label: config.totalLabel ?? "읽은 구절 수 총합",
      value: stats ? `${stats.completedVerses.toLocaleString()}절` : "-",
    },
    { label: "방문한 횟수", value: stats ? `${stats.activeDays}일` : "-" },
    { label: "완독 횟수", value: stats ? `${stats.completionCount}번` : "-" },
    {
      label: config.monthVerseLabel ?? "이번달 읽은 구절수",
      value: stats ? `${stats.monthCompletedVerses}절` : "-",
    },
  ];

  return (
    <div className="flex-1 overflow-y-auto px-4 py-3 md:px-8 md:py-6">
      <GoalBanner
        totalPct={totalPct}
        monthGoalPct={monthGoalPct}
        goal={status?.goal ?? null}
        onSaveGoal={onSaveGoal}border border-bluegrey-3 rounded-2xl p-3 md:px-5 md:py-4
      />

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="flex flex-col gap-4">
          <div className="grid grid-cols-2 gap-3">
            {statCards.map(({ label, value }) => (
              <div key={label} className="border border-bluegrey-3 rounded-xl p-3 md:p-4">
                <p className="text-sub-tit-4 font-bold text-grey-11 leading-tight">{value}</p>
                <p className="text-body-5 text-grey-5 mt-1">{label}</p>
              </div>
            ))}
          </div>

          <StreakCalendar
            readDates={status?.activeDates ?? []}
            calDate={calDate}
            setCalDate={setCalDate}
            mode={mode}
          />
        </div>

        <BibleProgress
          bookProgress={bookProgress}
          completed={completed}
          bookTab={bookTab}
          setBookTab={setBookTab}
          navigate={navigate}
          mode={mode}
        />
      </div>
    </div>
  );
}
