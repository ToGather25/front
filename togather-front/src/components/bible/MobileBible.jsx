import { useState, useEffect, useLayoutEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router";
import { useAuth } from "@/contexts/auth";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import BibleSourceNotice from "./BibleSourceNotice";
import BibleRankingView from "./BibleRankingView";
import BibleVersesView from "./BibleVersesView";
import BibleStatusView from "./BibleStatusView";
import { getBibleProgress, updateBibleProgress, updateBiblePosition } from "@/services/bibleService";
import bibleData from "@/data/bible.json";
import { BOOK_MAP, BOOK_ABBREV, OT, NT } from "@/config/bible.config";

/** 데스크톱(BibleRead.jsx/BibleWrite.jsx)과 동일한 목업 상수 — 백엔드에 랭킹/목표·스트릭
 * 데이터가 아직 없어 두 화면 모두 같은 자리표시 숫자를 쓴다. 실제 연동 전까지는
 * 모바일/데스크톱 표시가 어긋나지 않도록 값을 그대로 맞춘다. */
const MY_RANK = { rank: 22, name: "나", count: 20511, trend: 0 };
const READ_NEIGHBORS = [
  { rank: MY_RANK.rank + 1, name: "임예원", count: 14408, trend: -1 },
  MY_RANK,
  { rank: MY_RANK.rank - 1, name: "임예빈", count: 21511, trend: 1 },
];
const READ_MONTHLY = [];
const READ_TOTAL = [
  { rank: 1, name: "요한", count: 12345566, trend: 0 },
  { rank: 2, name: "베드로", count: 12344433, trend: 1 },
  { rank: 3, name: "김미정", count: 3342343, trend: -1 },
  { rank: 4, name: "김수빈", count: 5638383, trend: 2 },
  { rank: 5, name: "이미자", count: 234324, trend: 0 },
];
const MY_WRITE_RANK = { rank: 6, name: "나", count: 93, trend: 0 };
const WRITE_NEIGHBORS = [
  { rank: 7, name: "강민서", count: 71, trend: -1 },
  MY_WRITE_RANK,
  { rank: 5, name: "최유진", count: 154, trend: 1 },
];
const WRITE_MONTHLY = [
  { rank: 1, name: "박지호", count: 312 },
  { rank: 2, name: "김민준", count: 278 },
  { rank: 6, name: "나", count: 93 },
];
const WRITE_TOTAL = [
  { rank: 1, name: "박지호", count: 2841 },
  { rank: 2, name: "이서연", count: 2234 },
  { rank: 6, name: "나", count: 934 },
];
const MOCK_SAVED_VERSES = [
  {
    key: "로마서-8-28",
    book: "로마서",
    chapter: 8,
    num: 28,
    text: "우리가 알거니와 하나님을 사랑하는 자 곧 그 뜻대로 부르심을 입은 자들에게는 모든 것이 합력하여 선을 이루느니라",
  },
  {
    key: "마가복음-12-29",
    book: "마가복음",
    chapter: 12,
    num: "29~31",
    text: "예수께서 대답하시되 첫째는 이것이니 이스라엘아 들으라 주 곧 우리 하나님은 유일한 주시라 네 마음을 다하고 목숨을 다하고 뜻을 다하고 힘을 다하여 주 너의 하나님을 사랑하라 하신 것이요 둘째는 이것이니 네 이웃을 네 몸과 같이 사랑하라 하신 것이라 이에서 더 큰 계명이 없느니라",
  },
];
const BOOK_PROGRESS_READ = {
  창: 100, 출: 85, 레: 40, 민: 100, 신: 60, 수: 30, 삿: 0, 룻: 100, 삼상: 0, 삼하: 0,
  왕상: 0, 왕하: 0, 대상: 0, 대하: 0, 스: 0, 느: 0, 에: 0, 욥: 0, 시: 55, 잠: 20,
  전: 0, 아: 0, 사: 0, 렘: 0, 애: 0, 겔: 0, 단: 0, 호: 0, 욜: 0, 암: 0,
  옵: 0, 욘: 100, 미: 0, 나: 0, 합: 0, 습: 0, 학: 0, 슥: 0, 말: 0, 마: 70,
  막: 100, 눅: 0, 요: 100, 행: 0, 롬: 45, 고전: 0, 고후: 0, 갈: 100, 엡: 100, 빌: 100,
  골: 0, 살전: 0, 살후: 0, 딤전: 0, 딤후: 0, 딛: 0, 몬: 0, 히: 0, 약: 0, 벧전: 0,
  벧후: 0, 요일: 0, 요이: 0, 요삼: 0, 유: 0, 계: 0,
};
const BOOK_PROGRESS_WRITE = {
  창: 100, 출: 100, 레: 73, 민: 100, 신: 73, 수: 17, 삿: 21, 룻: 0, 삼상: 0, 삼하: 0,
  왕상: 0, 왕하: 0, 대상: 0, 대하: 0, 스: 0, 느: 0, 에: 0, 욥: 0, 시: 32, 잠: 0,
  전: 0, 아: 0, 사: 0, 렘: 0, 애: 0, 겔: 0, 단: 0, 호: 0, 욜: 0, 암: 0,
  옵: 0, 욘: 0, 미: 0, 나: 0, 합: 0, 습: 0, 학: 0, 슥: 0, 말: 0, 마: 45,
  막: 0, 눅: 0, 요: 100, 행: 0, 롬: 60, 고전: 0, 고후: 0, 갈: 100, 엡: 100, 빌: 0,
  골: 0, 살전: 0, 살후: 0, 딤전: 0, 딤후: 0, 딛: 0, 몬: 0, 히: 0, 약: 0, 벧전: 0,
  벧후: 0, 요일: 0, 요이: 0, 요삼: 0, 유: 0, 계: 0,
};
const READ_STATUS_CONFIG = {
  totalLabel: "읽은 구절 수 총합", totalValue: "128,450 절", visitCount: "215 일",
  completeCount: "1번", monthVerse: "248절", monthVerseLabel: "이번달 읽은 구절수",
};
const WRITE_STATUS_CONFIG = {
  totalLabel: "작성한 구절 수 총합", totalValue: "240,021절", visitCount: "320일",
  completeCount: "1번", monthVerse: "360절", monthVerseLabel: "이번달 필사 구절수",
};

const FONT_SIZE_CLASS = { s: "text-body-5", m: "text-body-3", l: "text-sub-tit-5" };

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
  for (const [key, text] of Object.entries(bibleData)) {
    const m = key.match(re);
    if (m) arr.push({ num: Number(m[1]), text: text.trim() });
  }
  return arr.sort((a, b) => a.num - b.num);
}

/** 키보드가 뜬 만큼의 높이(px)를 반환한다 — iOS/Android 모두 visualViewport가
 * 키보드만큼 줄어드는 반면 window.innerHeight(레이아웃 뷰포트)는 그대로라,
 * 그 차이가 곧 키보드 높이다. 하단 바를 이 값만큼 띄우면 키보드에 가려지지 않는다. */
function useKeyboardInset() {
  const [inset, setInset] = useState(0);

  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;

    function update() {
      setInset(Math.max(0, window.innerHeight - vv.height - vv.offsetTop));
    }

    update();
    vv.addEventListener("resize", update);
    vv.addEventListener("scroll", update);
    return () => {
      vv.removeEventListener("resize", update);
      vv.removeEventListener("scroll", update);
    };
  }, []);

  return inset;
}

function Icon({ d, size = 20, strokeWidth = 1.8, className = "" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      <path d={d} />
    </svg>
  );
}

function TopBar({ title, onBack }) {
  return (
    <header className="h-14 grid grid-cols-[36px_1fr_36px] items-center px-2 border-b border-bluegrey-2 shrink-0">
      {onBack ? (
        <button type="button" onClick={onBack} aria-label="뒤로" className="w-9 h-9 flex items-center justify-center text-grey-9">
          <Icon d="M15 18l-6-6 6-6" size={22} strokeWidth={2} />
        </button>
      ) : (
        <span />
      )}
      <h2 className="text-center text-body-3 font-bold text-grey-11 truncate">{title}</h2>
      <span />
    </header>
  );
}

/** 오른쪽 하단 floating "+" 버튼 — 탭하면 랭킹/내 구절/내 현황/모드 전환이 작은 메뉴로 펼쳐진다
 * (전체 화면 "메뉴" 페이지 대신 요즘 앱에서 흔한 floating action 메뉴 형태). */
/** 열릴 때마다 새로 마운트되므로 entered는 항상 false로 시작해 매번 나타나는
 * 애니메이션이 재생된다(부모에서 리셋해 줄 필요가 없다). */
function FloatingMenuBox({ items, onSelect }) {
  const [entered, setEntered] = useState(false);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  return (
    <div
      className={`w-38 bg-white border border-bluegrey-3 rounded-2xl shadow-xl overflow-hidden origin-bottom-right transition-all duration-200 py-2 ${
        entered ? "opacity-100 scale-100" : "opacity-0 scale-90"
      }`}
    >
      {items.map((item, i) => (
        <button
          key={item.label}
          type="button"
          onClick={() => onSelect(item.target)}
          className={`w-full px-4 py-2 text-body-5 font-semibold text-left whitespace-nowrap ${
            item.target === "exit" ? "text-red-400" : "text-grey-10"
          } ${i > 0 ? "border-t border-bluegrey-1" : ""}`}
        >
          {item.label}
        </button>
      ))}
    </div>
  );
}

function FloatingMenu({ mode, onNavigate }) {
  const [open, setOpen] = useState(false);

  const items = [
    { label: mode === "READ" ? "성경 쓰기로 전환" : "성경 읽기로 전환", target: "mode" },
    { label: "내 현황", target: "status" },
    { label: "내 구절", target: "verses" },
    { label: "랭킹", target: "ranking" },
    { label: "나가기", target: "exit" },
  ];

  return (
    <>
      {open && (
        <button
          type="button"
          aria-label="메뉴 닫기"
          onClick={() => setOpen(false)}
          className="fixed inset-0 z-30"
        />
      )}
      <div className="fixed right-5 bottom-6 z-40 flex flex-col items-end gap-3">
        {open && (
          <FloatingMenuBox
            items={items}
            onSelect={(target) => {
              onNavigate(target);
              setOpen(false);
            }}
          />
        )}
        <button
          type="button"
          onClick={() => setOpen((v) => !v)}
          aria-label={open ? "메뉴 닫기" : "메뉴 열기"}
          className={`w-14 h-14 rounded-full bg-primary text-white shadow-xl flex items-center justify-center transition-transform duration-200 ${open ? "rotate-45" : ""}`}
        >
          <Icon d="M12 5v14M5 12h14" size={26} strokeWidth={2.2} />
        </button>
      </div>
    </>
  );
}

/** 책(구약/신약) + 장(또는 절) 선택 바텀시트 — 공용 */
/** 열릴 때는 아래서 위로 올라오고, 닫을 때(배경 탭이든 손잡이 탭이든)는 아래로
 * 미끄러지며 사라진다 — 닫힘 전환이 끝나는 시점에 실제 onClose로 언마운트한다. */
const SHEET_DRAG_CLOSE_THRESHOLD = 80;

function PickerSheet({ title, tabs, onClose, children }) {
  const [closing, setClosing] = useState(false);
  const [entered, setEntered] = useState(false);
  const [dragY, setDragY] = useState(0);
  const draggingRef = useRef(false);
  const startYRef = useRef(0);

  useEffect(() => {
    const raf = requestAnimationFrame(() => setEntered(true));
    return () => cancelAnimationFrame(raf);
  }, []);

  function handleClose() {
    setClosing(true);
    setTimeout(() => onClose(), 200);
  }

  // 핸들/제목 영역에서만 드래그를 받는다 — 본문(children)은 자체 스크롤이 있어
  // 거기까지 드래그로 닫히면 스크롤과 충돌한다.
  function handleTouchStart(e) {
    draggingRef.current = true;
    startYRef.current = e.touches[0].clientY;
  }

  function handleTouchMove(e) {
    if (!draggingRef.current) return;
    const delta = e.touches[0].clientY - startYRef.current;
    if (delta > 0) setDragY(delta);
  }

  function handleTouchEnd() {
    if (!draggingRef.current) return;
    draggingRef.current = false;
    if (dragY > SHEET_DRAG_CLOSE_THRESHOLD) {
      handleClose();
    } else {
      setDragY(0);
    }
  }

  const visible = entered && !closing;

  return (
    <div className="fixed inset-0 z-[60]">
      <button
        type="button"
        aria-label="닫기"
        onClick={handleClose}
        className={`absolute inset-0 bg-grey-12/45 transition-opacity duration-200 ${visible ? "opacity-100" : "opacity-0"}`}
      />
      <div
        className={`absolute left-0 right-0 bottom-0 max-h-[80vh] flex flex-col bg-white rounded-t-[22px] pt-2.5 pb-6 ${
          dragY === 0 ? "transition-transform duration-200" : ""
        }`}
        style={{ transform: visible ? `translateY(${dragY}px)` : "translateY(100%)" }}
      >
        <div
          className="px-5 shrink-0 touch-none"
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          onTouchCancel={handleTouchEnd}
        >
          <button type="button" onClick={handleClose} aria-label="닫기" className="block w-10 h-1 rounded-full bg-bluegrey-3 mx-auto mb-3.5" />
          <h3 className="text-body-3 font-bold text-grey-11 mb-3">{title}</h3>
          {tabs}
        </div>
        <div className="px-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

function BookSheet({ current, onSelect, onClose }) {
  const [tab, setTab] = useState(OT.includes(current) ? "OT" : "NT");
  const list = tab === "OT" ? OT : NT;
  return (
    <PickerSheet
      title="성경 선택"
      onClose={onClose}
      tabs={
        <div className="grid grid-cols-2 bg-bluegrey-1 rounded-lg p-1 mb-3">
          {[["OT", "구약"], ["NT", "신약"]].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setTab(v)}
              className={`h-9 rounded-md text-body-5 ${v === tab ? "bg-white text-primary font-bold shadow-sm" : "text-grey-6"}`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      <div className="grid grid-cols-4 gap-2">
        {list.map((abbr) => (
          <button
            key={abbr}
            type="button"
            onClick={() => onSelect(abbr)}
            className={`h-12 rounded-lg border text-body-5 ${
              abbr === current ? "bg-primary border-primary text-white font-bold" : "border-bluegrey-3 text-grey-9"
            }`}
          >
            {BOOK_MAP[abbr]}
          </button>
        ))}
      </div>
    </PickerSheet>
  );
}

function NumberSheet({ title, count, current, onSelect, onClose, labelSuffix }) {
  return (
    <PickerSheet title={title} onClose={onClose}>
      <div className="grid grid-cols-5 gap-2">
        {Array.from({ length: count }, (_, i) => i + 1).map((n) => (
          <button
            key={n}
            type="button"
            onClick={() => onSelect(n)}
            className={`h-11 rounded-lg border text-body-5 ${
              n === current ? "bg-primary border-primary text-white font-bold" : "border-bluegrey-3 text-grey-9"
            }`}
          >
            {n}
            {labelSuffix}
          </button>
        ))}
      </div>
    </PickerSheet>
  );
}

/** 필사용 "장·절 선택" — 장을 먼저 고르면 그 장의 절 목록이 바로 아래에 나타난다. */
function ChapterVerseSheet({ book, chapters, chapter, verse, onSelect, onClose }) {
  const [tab, setTab] = useState("chapter");
  const [localChapter, setLocalChapter] = useState(chapter);
  const verses = useMemo(() => getVerses(book, localChapter), [book, localChapter]);

  return (
    <PickerSheet
      title="장·절 선택"
      onClose={onClose}
      tabs={
        <div className="grid grid-cols-2 bg-bluegrey-1 rounded-lg p-1 mb-3">
          {[
            ["chapter", "장"],
            ["verse", "절"],
          ].map(([v, label]) => (
            <button
              key={v}
              type="button"
              onClick={() => setTab(v)}
              className={`h-9 rounded-md text-body-5 ${v === tab ? "bg-white text-primary font-bold shadow-sm" : "text-grey-6"}`}
            >
              {label}
            </button>
          ))}
        </div>
      }
    >
      {tab === "chapter" ? (
        <div className="grid grid-cols-5 gap-2">
          {chapters.map((n) => (
            <button
              key={n}
              type="button"
              onClick={() => {
                setLocalChapter(n);
                setTab("verse");
              }}
              className={`h-10 rounded-lg border text-body-5 ${
                n === localChapter ? "bg-primary border-primary text-white font-bold" : "border-bluegrey-3 text-grey-9"
              }`}
            >
              {n}장
            </button>
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-5 gap-2">
          {verses.map((v) => (
            <button
              key={v.num}
              type="button"
              onClick={() => onSelect(localChapter, v.num)}
              className={`h-10 rounded-lg border text-body-5 ${
                localChapter === chapter && v.num === verse
                  ? "bg-primary border-primary text-white font-bold"
                  : "border-bluegrey-3 text-grey-9"
              }`}
            >
              {v.num}절
            </button>
          ))}
        </div>
      )}
    </PickerSheet>
  );
}

/** 글씨 크기 조절 — 아이콘 버튼을 누르면 하단 시트로 작게/보통/크게를 고른다 */
function FontSizeControl({ size, onChange }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="글씨 크기 조절"
        className="h-8.5 w-9 rounded-lg border border-bluegrey-3 flex items-center justify-center leading-none text-grey-7 shrink-0"
      >
        <span className="text-body-6 font-bold mb-1.5 mr-0.5">가</span>
        <span className="text-body-4 font-semibold mt-0.5">가</span>
      </button>
      {open && (
        <PickerSheet title="글씨 크기" onClose={() => setOpen(false)}>
          <div className="flex gap-3 pb-2">
            {[
              { key: "s", label: "작게", gaSize: "text-caption" },
              { key: "m", label: "보통", gaSize: "text-body-1" },
              { key: "l", label: "크게", gaSize: "text-sub-tit-2" },
            ].map(({ key, label, gaSize }) => (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onChange(key);
                  setOpen(false);
                }}
                className={`flex-1 flex flex-col items-center justify-center gap-2 py-5 rounded-xl border-2 transition-colors ${
                  key === size
                    ? "bg-primary border-primary text-white"
                    : "bg-white border-bluegrey-3 text-grey-9"
                }`}
              >
                <span className={`${gaSize} font-medium leading-none`}>가</span>
                <span className="text-body-5">{label}</span>
              </button>
            ))}
          </div>
        </PickerSheet>
      )}
    </>
  );
}

/** ────────── 읽기 본문 ────────── */
function ReadMain({
  book,
  chapter,
  fontSize,
  onOpenBook,
  onOpenChapter,
  onFontSize,
  savedVerses,
  onToggleSave,
  completedChapters,
  setCompletedChapters,
}) {
  const { currentUser } = useAuth();
  const [checkedVerses, setCheckedVerses] = useState({});

  useEffect(() => {
    if (!currentUser) return;
    updateBiblePosition("READ", { book, chapter }).catch((err) =>
      console.error("[MobileBible] 위치 저장 실패:", err),
    );
  }, [currentUser, book, chapter]);

  const verses = useMemo(() => getVerses(book, chapter), [book, chapter]);
  const allChecked = verses.length > 0 && verses.every((_, idx) => !!checkedVerses[idx]);

  useEffect(() => {
    if (completedChapters === null) return;
    if (!completedChapters.has(`${book}-${chapter}`)) {
      setCheckedVerses({});
      return;
    }
    const all = {};
    verses.forEach((_, idx) => {
      all[idx] = true;
    });
    setCheckedVerses(all);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedChapters, book, chapter]);

  useEffect(() => {
    if (!currentUser || completedChapters === null) return;
    const key = `${book}-${chapter}`;
    if (completedChapters.has(key) === allChecked) return;
    updateBibleProgress("READ", { book, chapter, completed: allChecked })
      .then(() => {
        setCompletedChapters((prev) => {
          const next = new Set(prev);
          if (allChecked) next.add(key);
          else next.delete(key);
          return next;
        });
      })
      .catch((err) => console.error("[MobileBible] 진도 저장 실패:", err));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allChecked]);

  const toggleVerse = useCallback((idx) => setCheckedVerses((prev) => ({ ...prev, [idx]: !prev[idx] })), []);
  const toggleAll = () => {
    if (allChecked) setCheckedVerses({});
    else {
      const all = {};
      verses.forEach((_, idx) => {
        all[idx] = true;
      });
      setCheckedVerses(all);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto flex flex-col">
      <div className="flex items-center justify-between px-5 py-2.5">
        <button type="button" onClick={onOpenBook} className="flex items-center gap-1 text-body-3 font-bold text-grey-11">
          {BOOK_MAP[book]} {chapter}장
          <Icon d="M6 9l6 6 6-6" size={18} strokeWidth={2} />
        </button>
        <div className="flex items-center gap-2">
          <FontSizeControl size={fontSize} onChange={onFontSize} />
          <button type="button" onClick={onOpenChapter} className="h-8.5 px-3 rounded-lg border border-bluegrey-3 text-body-5 text-grey-7">
            장 선택
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between px-5 pt-2 pb-4">
        <span className="text-caption text-grey-6">{verses.length}개 구절</span>
        <button type="button" onClick={toggleAll} className="text-caption font-semibold text-primary">
          {allChecked ? "전체 해제" : "전체 선택"}
        </button>
      </div>
      <div className="flex-1 px-5 flex flex-col gap-3 pb-6">
        {verses.map((v, idx) => {
          const saveKey = `${book}-${chapter}-${v.num}`;
          return (
            <div key={v.num} className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => toggleVerse(idx)}
                aria-pressed={!!checkedVerses[idx]}
                aria-label={`${v.num}절 완료 체크`}
                className={`mt-0.5 w-5 h-5 rounded-full border shrink-0 flex items-center justify-center ${
                  checkedVerses[idx] ? "bg-primary border-primary text-white" : "border-bluegrey-4 text-transparent"
                }`}
              >
                <Icon d="M5 12.5l4.5 4.5L19 7" size={12} strokeWidth={3} />
              </button>
              <p className={`flex-1 ${FONT_SIZE_CLASS[fontSize]} text-grey-10 leading-loose break-keep`}>
                <sup className="text-primary font-bold mr-1 text-[0.65em]">{v.num}</sup>
                {v.text}
              </p>
              <button
                type="button"
                onClick={() => onToggleSave(v)}
                aria-label="구절 저장"
                aria-pressed={!!savedVerses[saveKey]}
                className={`mt-0.5 shrink-0 ${savedVerses[saveKey] ? "text-red-400" : "text-grey-4"}`}
              >
                <Icon d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" size={20} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="px-5 pb-10">
        <BibleSourceNotice />
      </div>
    </div>
  );
}

/** ────────── 필사 본문 ────────── */
function WriteMain({
  book,
  chapter,
  verse,
  fontSize,
  onOpenBook,
  onOpenChapter,
  onOpenVerse,
  onFontSize,
  savedVerses,
  onToggleSave,
}) {
  const { currentUser } = useAuth();
  const [typed, setTyped] = useState("");
  const [isCorrect, setIsCorrect] = useState(null);
  const [todayCount, setTodayCount] = useState(0);
  const textareaRef = useRef(null);
  const footerRef = useRef(null);
  const [footerHeight, setFooterHeight] = useState(0);
  const keyboardInset = useKeyboardInset();

  // 하단 바 높이를 실제로 측정해서, 출처 문구가 그 위에 정확히 오도록(추측값
  // 대신) 스크롤 영역 바닥 여백을 맞춘다 — 키보드가 떠서 바가 움직일 때는
  // 신경쓰지 않는다(키보드 위에서는 가려져도 무방).
  useLayoutEffect(() => {
    if (footerRef.current) setFooterHeight(footerRef.current.offsetHeight);
  }, []);

  useEffect(() => {
    setTyped("");
    setIsCorrect(null);
  }, [book, chapter, verse]);

  useEffect(() => {
    if (!currentUser) return;
    updateBiblePosition("WRITE", { book, chapter, verse }).catch((err) =>
      console.error("[MobileBible] 위치 저장 실패:", err),
    );
  }, [currentUser, book, chapter, verse]);

  const verses = useMemo(() => getVerses(book, chapter), [book, chapter]);
  const current = verses.find((v) => v.num === verse);
  const target = current?.text ?? "";
  const idx = verses.findIndex((v) => v.num === verse);
  const nextVerse = verses[idx + 1] ?? null;
  const isDone = isCorrect === true;
  const position = idx + 1;
  const chapterProgress = verses.length > 0 ? (position / verses.length) * 100 : 0;

  useEffect(() => {
    if (!isDone || !nextVerse) return;
    const t = setTimeout(() => onOpenVerse(nextVerse.num), 700);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isDone, nextVerse]);

  function handleChange(e) {
    const val = e.target.value;
    if (val.length > target.length) return;
    setTyped(val);
    if (val.length === 0) {
      setIsCorrect(null);
      return;
    }
    if (val === target) {
      setIsCorrect(true);
      setTodayCount((c) => c + 1);
      updateBibleProgress("WRITE", { book, chapter, verse, completed: true }).catch((err) =>
        console.error("[MobileBible] 진도 저장 실패:", err),
      );
    } else {
      setIsCorrect(null);
    }
  }

  return (
    <>
    <div className="flex-1 overflow-y-auto flex flex-col">
      <div className="flex items-center justify-between px-5 py-2.5">
        <button type="button" onClick={onOpenBook} className="flex items-center gap-1 text-body-3 font-bold text-grey-11">
          {BOOK_MAP[book]} {chapter}장 {verse}절
          <Icon d="M6 9l6 6 6-6" size={18} strokeWidth={2} />
        </button>
        <div className="flex items-center gap-2">
          <FontSizeControl size={fontSize} onChange={onFontSize} />
          <button type="button" onClick={onOpenChapter} className="h-8.5 px-3 rounded-lg border border-bluegrey-3 text-body-5 text-grey-7">
            장/절 선택
          </button>
        </div>
      </div>
      <div className="px-5 py-3 flex items-center gap-3">
        <div className="relative flex-1 h-1 bg-bluegrey-2 rounded-full">
          <div
            className="absolute left-0 top-0 h-full bg-primary rounded-full transition-all duration-300"
            style={{ width: `${chapterProgress}%` }}
          />
          <div
            className="absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-primary transition-all duration-300"
            style={{ left: `calc(${chapterProgress}% - 6px)` }}
          />
        </div>
        <span className="text-caption text-grey-5 shrink-0">
          {position} / {verses.length}절
        </span>
      </div>
      <div className="flex-1 px-5 py-2 cursor-text" onClick={() => !isDone && textareaRef.current?.focus()}>
        <div className="flex items-center gap-2 mb-3">
          <span className="text-caption font-semibold text-primary">
            {BOOK_MAP[book]} {chapter}장 {verse}절
          </span>
          {isDone && (
            <>
              <span className="w-1 h-1 rounded-full bg-grey-3" />
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setTyped("");
                  setIsCorrect(null);
                  textareaRef.current?.focus();
                }}
                className="text-caption text-grey-4"
              >
                다시 쓰기
              </button>
            </>
          )}
        </div>
        {target ? (
          <div className="relative">
            {/* 구절을 연하게 깔아두고 입력한 만큼 진하게 채워 넣는다 — 웹 성경 쓰기와 동일한
             * "구절 위에 그대로 덧쓰는" 느낌. 실제 입력은 투명 textarea가 이 위에서 받는다. */}
            <div className={`${FONT_SIZE_CLASS[fontSize]} whitespace-pre-wrap tracking-wide select-none leading-loose break-keep`}>
              {target.split("").map((char, i) => {
                if (i < typed.length) {
                  return (
                    <span key={i} className={typed[i] === char ? "text-grey-11" : "text-red-400"}>
                      {typed[i]}
                    </span>
                  );
                }
                if (i === typed.length && !isDone) {
                  return (
                    <span key={i} className="relative">
                      <span className="absolute -left-px top-0 bottom-0 w-0.5 bg-primary animate-pulse" />
                      <span className="text-grey-3">{char}</span>
                    </span>
                  );
                }
                return (
                  <span key={i} className={isDone ? "text-grey-11" : "text-grey-3"}>
                    {char}
                  </span>
                );
              })}
            </div>
            {!isDone && (
              <textarea
                ref={textareaRef}
                value={typed}
                onChange={handleChange}
                onKeyDown={(e) => {
                  if (e.key === "Enter") e.preventDefault();
                }}
                autoFocus
                rows={1}
                className="absolute inset-0 w-full h-full opacity-0 resize-none cursor-text"
              />
            )}
          </div>
        ) : (
          <p className="text-body-5 text-grey-6">해당 구절이 없습니다.</p>
        )}
        {isDone && (
          <p className="mt-4 text-caption font-semibold text-primary">
            {nextVerse ? "완료! 다음 구절로 넘어갑니다." : "이 장의 마지막 구절을 완료했어요."}
          </p>
        )}
      </div>
      <div className="px-5" style={{ paddingBottom: footerHeight || 64 }}>
        <BibleSourceNotice />
      </div>
    </div>
    {/* 오늘 쓴 절 수 + 저장 — 이 페이지는 RootLayout 밖(AuthOnlyLayout)이라 전역
        바텀 네비가 없다. 평소엔 화면 맨 아래 붙어 있다가, 키보드가 뜬 만큼만
        visualViewport 기준으로 띄워서 키보드에 가려지지 않게 한다. 위 출처 문구의
        여백은 이 바의 실제 높이를 측정해 정확히 맞춘다(키보드가 떠서 바가 움직일
        때는 신경쓰지 않는다 — 그때는 가려져도 무방하다). */}
    <div
      ref={footerRef}
      className="fixed left-0 right-0 z-30 bg-white border-t border-bluegrey-2 px-5 pt-3 flex items-center justify-between transition-[bottom] duration-150"
      style={{
        bottom: keyboardInset,
        paddingBottom: keyboardInset > 0 ? "0.9rem" : "calc(0.9rem + env(safe-area-inset-bottom))",
      }}
    >
      <p className="text-body-5 text-grey-7 font-medium">오늘 쓴 절 수 : {todayCount}절</p>
      <button
        type="button"
        onClick={() => onToggleSave({ num: verse, text: target })}
        aria-label="구절 저장"
        aria-pressed={!!savedVerses[`${book}-${chapter}-${verse}`]}
        className={`shrink-0 ${savedVerses[`${book}-${chapter}-${verse}`] ? "text-red-400" : "text-grey-4"}`}
      >
        <Icon d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z" size={20} />
      </button>
    </div>
    </>
  );
}

export default function MobileBible({ mode }) {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  // FAB에서 모드를 전환하면 라우트가 바뀌어 이 컴포넌트가 새로 마운트된다 — 이미
  // 선택을 마친 상태이므로 초기 선택화면을 다시 보여주지 않고 바로 본문으로 간다.
  const [screen, setScreen] = useState(state?.skipChoose ? "main" : "choose");
  // 주보 "성경봉독" 링크처럼 특정 장으로 이동한 경우(state.book은 전체 이름) — 그 위치를
  // 기본값으로 쓰고, 아래 진도 조회 effect가 서버의 마지막 위치로 덮어쓰지 않게 가드한다.
  const [book, setBook] = useState(() => (state?.book && BOOK_ABBREV[state.book]) || "창");
  const [chapter, setChapter] = useState(() => (state?.book ? (state.chapter ?? 1) : 1));
  const [verse, setVerse] = useState(1);
  const [fontSize, setFontSize] = useState("m");
  const [sheet, setSheet] = useState(null); // null | "book" | "chapter" | "verse"
  const [savedVerses, setSavedVerses] = useState({});
  const [writeSavedVerses, setWriteSavedVerses] = useState({});
  const [completedChapters, setCompletedChapters] = useState(null);
  // 마지막 위치 복원이 끝나기 전에 읽기/쓰기 화면이 먼저 열리면, 그 화면의 위치 저장
  // effect가 기본값(창 1장)으로 서버를 덮어써 버린다 — 복원이 끝날 때까지 화면 진입을
  // 막아 이 경합을 없앤다.
  const [progressLoaded, setProgressLoaded] = useState(false);
  const loadedProgress = useRef(false);

  // 읽기 모드: 완료한 장 목록 + 마지막 위치를 진입 시 한 번 받아온다.
  useEffect(() => {
    if (mode !== "READ" || !currentUser || loadedProgress.current) return;
    loadedProgress.current = true;
    getBibleProgress("READ")
      .then(({ completed, lastPosition }) => {
        setCompletedChapters(new Set((completed ?? []).map((c) => `${c.book}-${c.chapter}`)));
        if (!state?.book && lastPosition?.book) {
          setBook(lastPosition.book);
          setChapter(lastPosition.chapter || 1);
        }
      })
      .catch((err) => {
        console.error("[MobileBible] 진도 조회 실패:", err);
        setCompletedChapters(new Set());
      })
      .finally(() => setProgressLoaded(true));
  }, [mode, currentUser]);

  // 필사 모드: 마지막 위치를 진입 시 한 번 받아온다. "내 구절"은 완료 기록이 아니라
  // ♥로 저장한 구절이라 로컬 state(writeSavedVerses)만으로 관리한다(읽기와 동일).
  useEffect(() => {
    if (mode !== "WRITE" || !currentUser || loadedProgress.current) return;
    loadedProgress.current = true;
    getBibleProgress("WRITE")
      .then(({ lastPosition }) => {
        if (!state?.book && lastPosition?.book) {
          setBook(lastPosition.book);
          setChapter(lastPosition.chapter || 1);
          setVerse(lastPosition.verse || 1);
        }
      })
      .catch((err) => console.error("[MobileBible] 진도 조회 실패:", err))
      .finally(() => setProgressLoaded(true));
  }, [mode, currentUser]);

  const chapters = useMemo(() => getChapters(book), [book]);

  function openModeRoute(targetMode) {
    if (targetMode === mode) {
      setScreen("main");
      return;
    }
    void navigate(targetMode === "READ" ? "/말씀/읽기" : "/말씀/필사", { state: { skipChoose: true } });
  }

  function selectBook(abbr) {
    setBook(abbr);
    setChapter(1);
    setVerse(1);
    setSheet(null);
  }
  function selectChapter(n) {
    setChapter(n);
    setVerse(1);
    setSheet(null);
  }

  function toggleSaveVerse(v) {
    const key = `${book}-${chapter}-${v.num}`;
    setSavedVerses((prev) => {
      if (prev[key]) {
        const { [key]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { key, book: BOOK_MAP[book], chapter, num: v.num, text: v.text } };
    });
  }

  function toggleSaveWriteVerse(v) {
    const key = `${book}-${chapter}-${v.num}`;
    setWriteSavedVerses((prev) => {
      if (prev[key]) {
        const { [key]: _removed, ...rest } = prev;
        return rest;
      }
      return { ...prev, [key]: { key, book: BOOK_MAP[book], chapter, num: v.num, text: v.text } };
    });
  }

  if (!currentUser) {
    return (
      <LoginRequiredModal
        message={`성경 ${mode === "READ" ? "읽기" : "필사"}를 이용하려면 로그인해 주세요.`}
        onCancel={() => navigate("/")}
      />
    );
  }

  const modeLabel = mode === "READ" ? "읽기" : "필사";

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-10">
      {screen === "choose" && (
        <>
          <TopBar title="성경" onBack={() => navigate(-1)} />
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 pb-20">
            <p className="text-sub-tit-3 font-semibold text-grey-9 mb-2">오늘 하실 신앙 활동은 무엇인가요?</p>
            <button
              type="button"
              onClick={() => openModeRoute("READ")}
              className="w-full h-16 rounded-2xl bg-primary text-white text-sub-tit-5 font-bold"
            >
              성경 읽기
            </button>
            <button
              type="button"
              onClick={() => openModeRoute("WRITE")}
              className="w-full h-16 rounded-2xl border border-bluegrey-3 text-grey-10 text-sub-tit-5 font-bold"
            >
              성경 쓰기
            </button>
          </div>
        </>
      )}

      {screen === "main" && (
        <>
          <TopBar title={`성경 ${modeLabel}`} onBack={() => setScreen("choose")} />
          {!progressLoaded ? (
            <div className="flex-1" />
          ) : mode === "READ" ? (
            <ReadMain
              book={book}
              chapter={chapter}
              fontSize={fontSize}
              onOpenBook={() => setSheet("book")}
              onOpenChapter={() => setSheet("chapter")}
              onFontSize={setFontSize}
              savedVerses={savedVerses}
              onToggleSave={toggleSaveVerse}
              completedChapters={completedChapters}
              setCompletedChapters={setCompletedChapters}
            />
          ) : (
            <WriteMain
              book={book}
              chapter={chapter}
              verse={verse}
              fontSize={fontSize}
              onOpenBook={() => setSheet("book")}
              onOpenChapter={() => setSheet("chapterverse")}
              onOpenVerse={(n) => setVerse(n)}
              onFontSize={setFontSize}
              savedVerses={writeSavedVerses}
              onToggleSave={toggleSaveWriteVerse}
            />
          )}
        </>
      )}

      {screen === "ranking" && (
        <>
          <TopBar title="랭킹" onBack={() => setScreen("main")} />
          <BibleRankingView
            neighbors={mode === "READ" ? READ_NEIGHBORS : WRITE_NEIGHBORS}
            monthly={mode === "READ" ? READ_MONTHLY : WRITE_MONTHLY}
            total={mode === "READ" ? READ_TOTAL : WRITE_TOTAL}
          />
        </>
      )}

      {screen === "verses" && (
        <>
          <TopBar title="내 구절" onBack={() => setScreen("main")} />
          <BibleVersesView
            mode={mode === "READ" ? "read" : "write"}
            items={Object.values(mode === "READ" ? savedVerses : writeSavedVerses)}
            mockItems={mode === "READ" ? MOCK_SAVED_VERSES : []}
            onRemove={(key) => {
              const setter = mode === "READ" ? setSavedVerses : setWriteSavedVerses;
              setter((prev) => {
                const { [key]: _removed, ...rest } = prev;
                return rest;
              });
            }}
            onSelect={(v) => {
              const abbr = BOOK_ABBREV[v.book] ?? BOOK_ABBREV[v.bookName] ?? book;
              setBook(abbr);
              setChapter(v.chapter);
              if (mode === "WRITE") setVerse(typeof v.num === "number" ? v.num : 1);
              setScreen("main");
            }}
          />
        </>
      )}

      {screen === "status" && (
        <>
          <TopBar title="내 현황" onBack={() => setScreen("main")} />
          <BibleStatusView
            mode={mode === "READ" ? "read" : "write"}
            bookProgress={mode === "READ" ? BOOK_PROGRESS_READ : BOOK_PROGRESS_WRITE}
            config={mode === "READ" ? READ_STATUS_CONFIG : WRITE_STATUS_CONFIG}
          />
        </>
      )}

      {screen !== "choose" && (
        <FloatingMenu
          mode={mode}
          onNavigate={(target) => {
            if (target === "mode") openModeRoute(mode === "READ" ? "WRITE" : "READ");
            else if (target === "exit") void navigate("/");
            else setScreen(target);
          }}
        />
      )}

      {sheet === "book" && <BookSheet current={book} onSelect={selectBook} onClose={() => setSheet(null)} />}
      {sheet === "chapter" && (
        <NumberSheet
          title="장 선택"
          count={chapters.length || 1}
          current={chapter}
          onSelect={selectChapter}
          onClose={() => setSheet(null)}
          labelSuffix="장"
        />
      )}
      {sheet === "chapterverse" && (
        <ChapterVerseSheet
          book={book}
          chapters={chapters}
          chapter={chapter}
          verse={verse}
          onSelect={(c, v) => {
            setChapter(c);
            setVerse(v);
            setSheet(null);
          }}
          onClose={() => setSheet(null)}
        />
      )}
    </div>
  );
}
