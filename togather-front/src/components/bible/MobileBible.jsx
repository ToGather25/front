import { useState, useEffect, useMemo, useRef, useCallback } from "react";
import { useNavigate, useLocation } from "react-router";
import { useAuth } from "@/contexts/auth";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import BibleTutorial from "./BibleTutorial";
import { useToast } from "@/contexts/ToastContext";
import BibleSourceNotice from "./BibleSourceNotice";
import BibleRankingView from "./BibleRankingView";
import BibleVersesView from "./BibleVersesView";
import BibleStatusView from "./BibleStatusView";
import {
  getBibleProgress,
  updateBibleProgress,
  updateBiblePosition,
} from "@/services/bibleService";
import { useBibleLibrary } from "@/hooks/useBibleLibrary";
import bibleData from "@/data/bible.json";
import { BOOK_MAP, BOOK_ABBREV, OT, NT } from "@/config/bible.config";

const READ_STATUS_CONFIG = {
  totalLabel: "읽은 구절 수 총합",
  monthVerseLabel: "이번달 읽은 구절수",
};
const WRITE_STATUS_CONFIG = {
  totalLabel: "작성한 구절 수 총합",
  monthVerseLabel: "이번달 쓰기 구절수",
};

const FONT_SIZE_CLASS = {
  s: "text-bible-mobile-sm",
  m: "text-bible-mobile-md",
  l: "text-bible-mobile-lg",
};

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

// 시편은 "장"이 아니라 "편"으로 부른다(데스크톱 BibleRead.jsx/BibleWrite.jsx와 동일 규칙).
function chapterLabel(bookAbbr) {
  return BOOK_MAP[bookAbbr] === "시편" ? "편" : "장";
}

// 필사용 textarea는 글자 위에 그대로 덧쓰는 효과라 커서가 항상 "입력한 글자 다음"에
// 있어야 한다 — 다른 곳을 탭했다 돌아오거나 글자 중간을 탭하면 브라우저가 커서를
// 앞/중간으로 옮겨버려서, 그 상태로 지우기를 눌러도 끝 글자가 지워지지 않는다.
function snapCaretToEnd(e) {
  const len = e.target.value.length;
  e.target.setSelectionRange(len, len);
}

function Icon({ d, size = 20, strokeWidth = 1.8, className = "", fill = "none" }) {
  return (
    <svg
      className={className}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill={fill}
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

const HEART_D =
  "M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.3a4.3 4.3 0 0 1 7.5 2.5C19.5 15.4 12 20 12 20z";

/** 구절 저장(하트) 버튼 — 저장된 상태면 하트를 꽉 채워서 보여준다(데스크톱 BibleRead.jsx와
 * 동일한 표시 규칙). ReadMain/WriteMain이 공유한다. */
function SaveVerseButton({ saved, onClick }) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-label="구절 저장"
      aria-pressed={saved}
      className={`mt-0.5 shrink-0 ${saved ? "text-red-400" : "text-grey-4"}`}
    >
      <Icon d={HEART_D} size={20} fill={saved ? "currentColor" : "none"} />
    </button>
  );
}

function TopBar({ title, onBack }) {
  return (
    <header className="h-14 grid grid-cols-[var(--grid-mobile-header)] items-center px-2 border-b border-bluegrey-2 shrink-0">
      {onBack ? (
        <button
          type="button"
          onClick={onBack}
          aria-label="뒤로"
          className="w-9 h-9 flex items-center justify-center text-grey-9"
        >
          <Icon d="M15 18l-6-6 6-6" size={22} strokeWidth={2} />
        </button>
      ) : (
        <span />
      )}
      <h2 className="text-center text-sub-tit-3 font-bold text-grey-12 truncate">{title}</h2>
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

function FloatingMenu({ mode, screen, visible = true, onNavigate }) {
  const [open, setOpen] = useState(false);

  // 스크롤에 의해 숨겨질 때는 펼쳐진 메뉴도 같이 접어, 다시 나타났을 때 메뉴가
  // 열린 채로 뜨는 어색한 상태를 막는다.
  useEffect(() => {
    if (!visible) setOpen(false);
  }, [visible]);

  // 랭킹/내 구절/내 현황 화면에서도 메뉴로 바로 이동할 수 있게 올려둔다 — main 화면에서는
  // 이동할 곳이 자기 자신이라 숨긴다. main으로 돌아가는 경로는 메뉴가 아니라 FAB 바로
  // 위의 전용 버튼(flip-backward 아이콘)으로 뺐다.
  const items = [
    { label: mode === "READ" ? "성경 쓰기로 전환" : "성경 읽기로 전환", target: "mode" },
    { label: "내 현황", target: "status" },
    { label: "내 구절", target: "verses" },
    { label: "랭킹 보기", target: "ranking" },
    { label: "나가기", target: "exit" },
  ];

  // 쓰기의 "성경 구절" 본문 화면만 이전장/다음장 버튼과 겹치지 않게 bottom-23으로
  // 띄운다. 그 외(읽기 전체, 쓰기의 랭킹/내 구절/내 현황 등)는 읽기와 동일하게 bottom-6.
  const bottomClass = mode === "WRITE" && screen === "main" ? "bottom-23" : "bottom-6";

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
      <div
        className={`fixed right-5 ${bottomClass} z-40 flex flex-col items-end gap-3 transition-all duration-200 ${
          visible ? "translate-y-0 opacity-100" : "translate-y-16 opacity-0 pointer-events-none"
        }`}
      >
        {open && (
          <FloatingMenuBox
            items={items}
            onSelect={(target) => {
              onNavigate(target);
              setOpen(false);
            }}
          />
        )}
        {screen !== "main" && (
          <button
            type="button"
            onClick={() => onNavigate("main")}
            aria-label={mode === "READ" ? "읽기로 돌아가기" : "쓰기로 돌아가기"}
            className="w-14 h-14 rounded-full bg-primary text-white shadow-xl flex items-center justify-center"
          >
            <Icon
              d="M3 9H16.5C18.9853 9 21 11.0147 21 13.5C21 15.9853 18.9853 18 16.5 18H12M7 13L3 9L7 5"
              size={24}
              strokeWidth={1.4}
            />
          </button>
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
        className={`absolute left-0 right-0 bottom-0 max-h-[70vh] flex flex-col bg-white rounded-t-[var(--size-22)] pt-2.5 pb-6 ${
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
          <button
            type="button"
            onClick={handleClose}
            aria-label="닫기"
            className="block w-10 h-1 rounded-full bg-bluegrey-3 mx-auto mb-3.5"
          />
          <h3 className="text-body-3 font-bold text-grey-12 mb-3">{title}</h3>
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
          {[
            ["OT", "구약"],
            ["NT", "신약"],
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
      <div className="grid grid-cols-4 gap-2">
        {list.map((abbr) => (
          <button
            key={abbr}
            type="button"
            onClick={() => onSelect(abbr)}
            className={`h-12 rounded-lg border text-body-5 ${
              abbr === current
                ? "bg-primary border-primary text-white font-bold"
                : "border-bluegrey-3 text-grey-9"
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
              n === current
                ? "bg-primary border-primary text-white font-bold"
                : "border-bluegrey-3 text-grey-9"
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

/** 쓰기용 "장·절 선택" — 장을 먼저 고르면 그 장의 절 목록이 바로 아래에 나타난다. */
function ChapterVerseSheet({ book, chapters, chapter, verse, onSelect, onClose }) {
  const [tab, setTab] = useState("chapter");
  const [localChapter, setLocalChapter] = useState(chapter);
  const verses = useMemo(() => getVerses(book, localChapter), [book, localChapter]);

  const unit = chapterLabel(book);

  return (
    <PickerSheet
      title={`${unit}·절 선택`}
      onClose={onClose}
      tabs={
        <div className="grid grid-cols-2 bg-bluegrey-1 rounded-lg p-1 mb-3">
          {[
            ["chapter", unit],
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
                n === localChapter
                  ? "bg-primary border-primary text-white font-bold"
                  : "border-bluegrey-3 text-grey-9"
              }`}
            >
              {n}
              {unit}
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

/** 아직 안 읽은 구절이 남은 채로 다음 장으로 넘어가려 할 때 뜨는 확인 팝업 */
function ConfirmReadAllModal({ onConfirm, onCancel }) {
  return (
    <div
      className="fixed inset-0 z-[70] bg-grey-12/45 flex items-center justify-center px-8"
      onClick={onCancel}
    >
      <div
        className="w-full max-w-xs bg-white rounded-2xl p-6"
        onClick={(e) => e.stopPropagation()}
      >
        <p className="text-body-3 font-bold text-grey-12 text-center mb-1.5">
          모든 구절을 읽음 처리할까요?
        </p>
        <p className="text-body-5 text-grey-6 text-center mb-5">
          아직 체크하지 않은 구절이 남아 있어요.
        </p>
        <div className="flex gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="flex-1 h-11 rounded-xl bg-grey-1 text-grey-6 text-body-4 font-semibold"
          >
            취소
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="flex-1 h-11 rounded-xl bg-primary text-white text-body-4 font-semibold"
          >
            확인
          </button>
        </div>
      </div>
    </div>
  );
}

/** 하단 이전장/다음장 버튼 — 읽기·쓰기 공통 */
function ChapterNavButtons({ onPrev, onNext, hasPrev, hasNext }) {
  return (
    <div className="flex items-center gap-3 pt-1">
      <button
        type="button"
        onClick={onPrev}
        disabled={!hasPrev}
        className="flex-1 h-12 rounded-xl bg-grey-1 text-grey-5 text-body-3 font-semibold disabled:opacity-50"
      >
        이전 장
      </button>
      <button
        type="button"
        onClick={onNext}
        disabled={!hasNext}
        className="flex-1 h-12 rounded-xl bg-primary text-white text-body-3 font-semibold disabled:opacity-50"
      >
        다음 장
      </button>
    </div>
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
  completedVerses,
  setCompletedVerses,
  onProgressSaved,
  onPrevChapter,
  onNextChapter,
  hasPrevChapter,
  hasNextChapter,
  onScroll,
}) {
  const { currentUser } = useAuth();
  const pushToast = useToast();
  const [checkedVerses, setCheckedVerses] = useState({});
  const [showNextConfirm, setShowNextConfirm] = useState(false);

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
    if (completedChapters.has(`${book}-${chapter}`)) {
      const all = {};
      verses.forEach((_, idx) => {
        all[idx] = true;
      });
      setCheckedVerses(all);
      return;
    }
    const restored = {};
    verses.forEach((v, idx) => {
      if (completedVerses.has(`${book}-${chapter}-${v.num}`)) restored[idx] = true;
    });
    setCheckedVerses(restored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedChapters, completedVerses, book, chapter]);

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
        onProgressSaved(book, chapter, 0, allChecked);
      })
      .catch((err) => {
        console.error("[MobileBible] 진도 저장 실패:", err);
        pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
        toggleAll();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allChecked]);

  const toggleVerse = useCallback(
    (idx) => {
      const num = verses[idx]?.num;
      const next = !checkedVerses[idx];
      setCheckedVerses((prev) => ({ ...prev, [idx]: next }));
      if (!currentUser || num == null) return;
      updateBibleProgress("READ", { book, chapter, verse: num, completed: next })
        .then(() => {
          setCompletedVerses((prev) => {
            const key = `${book}-${chapter}-${num}`;
            const set = new Set(prev);
            if (next) set.add(key);
            else set.delete(key);
            return set;
          });
          onProgressSaved(book, chapter, num, next);
        })
        .catch((err) => {
          console.error("[MobileBible] 구절 읽음 저장 실패:", err);
          pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
          setCheckedVerses((prev) => ({ ...prev, [idx]: !next }));
        });
    },
    [
      verses,
      checkedVerses,
      currentUser,
      book,
      chapter,
      setCompletedVerses,
      onProgressSaved,
      pushToast,
    ],
  );

  // 본문을 한 번 탭하면 읽음 표시, 빠르게 두 번 탭하면 좋아요(저장) — 데스크톱(BibleRead.jsx)과
  // 같은 220ms 더블탭 판정. 체크박스·하트 버튼은 각자 바로 토글되고 이 타이머를 안 탄다.
  const clickTimers = useRef({});
  const handleVerseTextClick = useCallback(
    (idx, v) => {
      if (clickTimers.current[idx]) {
        clearTimeout(clickTimers.current[idx]);
        delete clickTimers.current[idx];
        onToggleSave(v);
      } else {
        clickTimers.current[idx] = setTimeout(() => {
          delete clickTimers.current[idx];
          toggleVerse(idx);
        }, 220);
      }
    },
    [onToggleSave, toggleVerse],
  );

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

  // 체크가 안 끝난 채로 다음 장을 누르면, 바로 넘어가지 않고 "전체 읽음 처리"
  // 여부를 먼저 물어본다 — 넘어간 뒤에는 이 장으로 돌아와 체크하기 번거로워서다.
  function handleNextClick() {
    if (allChecked || verses.length === 0) {
      onNextChapter();
    } else {
      setShowNextConfirm(true);
    }
  }

  function confirmReadAll() {
    setShowNextConfirm(false);
    const key = `${book}-${chapter}`;
    if (currentUser && !completedChapters?.has(key)) {
      updateBibleProgress("READ", { book, chapter, completed: true })
        .then(() => {
          setCompletedChapters((prev) => new Set(prev).add(key));
          onProgressSaved(book, chapter, 0, true);
        })
        .catch((err) => {
          console.error("[MobileBible] 진도 저장 실패:", err);
          pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
        });
    }
    onNextChapter();
  }

  return (
    <div className="flex-1 overflow-y-auto flex flex-col" onScroll={onScroll}>
      <div className="flex items-center justify-between px-5 py-2.5">
        <button
          type="button"
          onClick={onOpenBook}
          className="flex items-center gap-1 text-body-3 font-bold text-grey-12"
        >
          {BOOK_MAP[book]} {chapter}
          {chapterLabel(book)}
          <Icon d="M6 9l6 6 6-6" size={18} strokeWidth={2} />
        </button>
        <div className="flex items-center gap-2">
          <FontSizeControl size={fontSize} onChange={onFontSize} />
          <button
            type="button"
            onClick={onOpenChapter}
            className="h-8.5 px-3 rounded-lg border border-bluegrey-3 text-body-5 text-grey-7"
          >
            {chapterLabel(book)} 선택
          </button>
        </div>
      </div>
      <div className="flex items-center justify-between px-5 pt-2 pb-4">
        <span className="text-caption text-grey-6">{verses.length}개 구절</span>
        <button
          type="button"
          onClick={toggleAll}
          className="text-caption font-semibold text-primary"
        >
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
                  checkedVerses[idx]
                    ? "bg-primary border-primary text-white"
                    : "border-bluegrey-4 text-transparent"
                }`}
              >
                <Icon d="M5 12.5l4.5 4.5L19 7" size={12} strokeWidth={3} />
              </button>
              <p
                onClick={() => handleVerseTextClick(idx, v)}
                className={`flex-1 ${FONT_SIZE_CLASS[fontSize]} text-grey-10 leading-loose break-keep cursor-pointer select-none`}
              >
                <sup className="text-primary font-bold mr-1 text-[0.65em]">{v.num}</sup>
                {v.text}
              </p>
              <SaveVerseButton saved={!!savedVerses[saveKey]} onClick={() => onToggleSave(v)} />
            </div>
          );
        })}
      </div>
      <div className="px-4 pb-8 flex flex-col gap-6">
        <ChapterNavButtons
          onPrev={onPrevChapter}
          onNext={handleNextClick}
          hasPrev={hasPrevChapter}
          hasNext={hasNextChapter}
        />
      </div>
      {showNextConfirm && (
        <ConfirmReadAllModal
          onConfirm={confirmReadAll}
          onCancel={() => setShowNextConfirm(false)}
        />
      )}
    </div>
  );
}

/** ────────── 쓰기 본문 ────────── */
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
  onPrevChapter,
  onNextChapter,
  hasPrevChapter,
  hasNextChapter,
  onProgressSaved,
}) {
  const { currentUser } = useAuth();
  const pushToast = useToast();
  const [typed, setTyped] = useState("");
  const [isCorrect, setIsCorrect] = useState(null);
  const [todayCount, setTodayCount] = useState(0);
  const textareaRef = useRef(null);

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
    const t = setTimeout(() => onOpenVerse(nextVerse.num), 250);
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
      updateBibleProgress("WRITE", { book, chapter, verse, completed: true })
        .then(() => onProgressSaved(book, chapter, verse, true))
        .catch((err) => {
          console.error("[MobileBible] 진도 저장 실패:", err);
          pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
          setTodayCount((c) => c - 1);
        });
    } else {
      setIsCorrect(null);
    }
  }

  return (
    <div className="flex-1 overflow-y-auto flex flex-col">
      <div className="flex items-center justify-between px-5 py-2.5">
        <button
          type="button"
          onClick={onOpenBook}
          className="flex items-center gap-1 text-body-3 font-bold text-grey-12"
        >
          {BOOK_MAP[book]} {chapter}
          {chapterLabel(book)} {verse}절
          <Icon d="M6 9l6 6 6-6" size={18} strokeWidth={2} />
        </button>
        <div className="flex items-center gap-2">
          <FontSizeControl size={fontSize} onChange={onFontSize} />
          <button
            type="button"
            onClick={onOpenChapter}
            className="h-8.5 px-3 rounded-lg border border-bluegrey-3 text-body-5 text-grey-7"
          >
            {chapterLabel(book)}/절 선택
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
            style={{ left: `calc(${chapterProgress}% - var(--size-6))` }}
          />
        </div>
        <span className="text-caption text-grey-5 shrink-0">
          {position} / {verses.length}절
        </span>
      </div>
      <div
        className="flex-1 px-5 py-2 cursor-text"
        onClick={() => !isDone && textareaRef.current?.focus()}
      >
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="text-caption font-semibold text-primary">
              {BOOK_MAP[book]} {chapter}
              {chapterLabel(book)} {verse}절
            </span>
          </div>
          <SaveVerseButton
            saved={!!savedVerses[`${book}-${chapter}-${verse}`]}
            onClick={(e) => {
              e.stopPropagation();
              onToggleSave({ num: verse, text: target });
            }}
          />
        </div>
        {target ? (
          <div className="relative">
            {/* 구절을 연하게 깔아두고 입력한 만큼 진하게 채워 넣는다 — 웹 성경 쓰기와 동일한
             * "구절 위에 그대로 덧쓰는" 느낌. 실제 입력은 투명 textarea가 이 위에서 받는다. */}
            <div
              className={`${FONT_SIZE_CLASS[fontSize]} whitespace-pre-wrap tracking-wide select-none leading-loose break-keep`}
            >
              {target.split("").map((char, i) => {
                if (i < typed.length) {
                  return (
                    <span key={i} className={typed[i] === char ? "text-grey-12" : "text-red-400"}>
                      {typed[i]}
                    </span>
                  );
                }
                if (i === typed.length && !isDone) {
                  return (
                    <span key={i} className="relative">
                      <span className="absolute -left-px top-0 bottom-0 w-0.5 bg-primary animate-pulse" />
                      <span className="text-grey-4">{char}</span>
                    </span>
                  );
                }
                return (
                  <span key={i} className={isDone ? "text-grey-12" : "text-grey-4"}>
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
                onFocus={snapCaretToEnd}
                onClick={snapCaretToEnd}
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
        {isDone && !nextVerse && (
          <p className="mt-4 text-caption font-semibold text-primary">
            이 장의 마지막 구절을 완료했어요.
          </p>
        )}
      </div>
      {/* 고정 하단 바 대신 본문 흐름 안에 둔다 — FAB(+)에 가려지지 않고, 출처 문구가
          항상 화면 맨 아래에 온다. */}
      <div className="px-4 pb-8 flex flex-col gap-4">
        <p className="text-body-5 text-grey-7 font-medium">
          오늘 쓴 절 수 : <span className="text-blue-5">{todayCount}절</span>
        </p>
        <ChapterNavButtons
          onPrev={onPrevChapter}
          onNext={onNextChapter}
          hasPrev={hasPrevChapter}
          hasNext={hasNextChapter}
        />
      </div>
    </div>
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
  const [verse, setVerse] = useState(() => (state?.book ? (state.verse ?? 1) : 1));
  const [fontSize, setFontSize] = useState("m");
  const [sheet, setSheet] = useState(null); // null | "book" | "chapter" | "verse"
  const {
    savedVerses: savedVersesList,
    addSavedVerse,
    removeSavedVerse,
    status,
    ranking,
    saveGoal,
    refreshStatus,
  } = useBibleLibrary(mode, !!currentUser);
  const pushToast = useToast();
  const [completedChapters, setCompletedChapters] = useState(null);
  // 장 전체 완료(verse=0)와 별개로 개별 구절 체크(READ)도 서버에 저장·복원해야 한다 —
  // "book-chapter-verse" 키 Set.
  const [completedVerses, setCompletedVerses] = useState(new Set());
  // "내 현황" 책별 진행률·상세 팝업에 그대로 넘길 원본 완료 기록(서버 응답 그대로, book은 약어).
  const [completedList, setCompletedList] = useState([]);

  // 읽기/쓰기 저장이 성공하면 완료 기록과 전체 현황(status)을 함께 갱신한다 — 안 하면
  // "내 현황" 탭이 다시 들어오기 전까지 방금 읽거나 쓴 결과를 못 보여준다.
  const onProgressSaved = useCallback(
    (bookAbbr, chapterNum, verseNum, completed) => {
      setCompletedList((prev) => {
        const filtered = prev.filter(
          (c) => !(c.book === bookAbbr && c.chapter === chapterNum && (c.verse || 0) === verseNum),
        );
        return completed
          ? [...filtered, { book: bookAbbr, chapter: chapterNum, verse: verseNum }]
          : filtered;
      });
      refreshStatus();
    },
    [refreshStatus],
  );
  // 마지막 위치 복원이 끝나기 전에 읽기/쓰기 화면이 먼저 열리면, 그 화면의 위치 저장
  // effect가 기본값(창 1장)으로 서버를 덮어써 버린다 — 복원이 끝날 때까지 화면 진입을
  // 막아 이 경합을 없앤다.
  const [progressLoaded, setProgressLoaded] = useState(false);
  const loadedProgress = useRef(false);

  // "내 현황" 팝업에서 장을 클릭하면 같은 경로로 다시 navigate하는데(모드가 안 바뀌면
  // 라우트도 안 바뀌어 컴포넌트가 리마운트되지 않는다), 위 useState 초기값들은 처음
  // 마운트될 때 딱 한 번만 읽히므로 state가 또 바뀌어도 반영되지 않았다 — 최초 마운트
  // 이후의 state 변화만 여기서 직접 반영한다.
  const isFirstStateRef = useRef(true);
  useEffect(() => {
    if (isFirstStateRef.current) {
      isFirstStateRef.current = false;
      return;
    }
    if (!state?.book) return;
    const abbr = BOOK_ABBREV[state.book];
    if (!abbr) return;
    setBook(abbr);
    setChapter(state.chapter ?? 1);
    setVerse(state.verse ?? 1);
    setScreen("main");
  }, [state]);

  // 읽기 화면 FAB(+) 숨김/표시 — 아래로 스크롤하면 숨기고 위로 스크롤하면 다시 보여준다.
  // (쓰기 화면은 이전장/다음장 버튼과 안 겹치는 고정 위치라 이 로직을 타지 않는다.)
  const [fabVisible, setFabVisible] = useState(true);
  const lastScrollTopRef = useRef(0);
  const handleReadScroll = useCallback((e) => {
    const el = e.currentTarget;
    const top = el.scrollTop;
    const diff = top - lastScrollTopRef.current;
    lastScrollTopRef.current = top;
    if (Math.abs(diff) < 4) return;
    // 바닥에 닿으면(또는 오버스크롤 바운스로 scrollTop이 살짝 줄어들면) 모바일에서
    // "위로 스크롤"로 오인해 FAB가 다시 떴다 — 바닥 근처에서는 방향 판정을 건너뛰어
    // 계속 숨겨진 채로 둔다. 오직 실제로 위로 스크롤할 때만 다시 보여준다.
    const atBottom = top >= el.scrollHeight - el.clientHeight - 4;
    if (atBottom) return;
    setFabVisible(diff < 0);
  }, []);

  // 읽기 모드: 완료한 장 목록 + 마지막 위치를 진입 시 한 번 받아온다.
  useEffect(() => {
    if (mode !== "READ" || !currentUser || loadedProgress.current) return;
    loadedProgress.current = true;
    getBibleProgress("READ")
      .then(({ completed, lastPosition }) => {
        const list = completed ?? [];
        setCompletedList(list);
        setCompletedChapters(
          new Set(list.filter((c) => !c.verse).map((c) => `${c.book}-${c.chapter}`)),
        );
        setCompletedVerses(
          new Set(list.filter((c) => c.verse).map((c) => `${c.book}-${c.chapter}-${c.verse}`)),
        );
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

  // 쓰기 모드: 완료 기록 + 마지막 위치를 진입 시 한 번 받아온다. "내 구절"(♥로 저장한 구절)은
  // 완료 기록과 별개로 useBibleLibrary가 /bible/saved-verses에서 받아온다.
  useEffect(() => {
    if (mode !== "WRITE" || !currentUser || loadedProgress.current) return;
    loadedProgress.current = true;
    getBibleProgress("WRITE")
      .then(({ completed, lastPosition }) => {
        setCompletedList(completed ?? []);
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
  const allBooks = useMemo(() => [...OT, ...NT], []);
  const hasPrevChapter = book !== allBooks[0] || chapter !== 1;
  const hasNextChapter =
    book !== allBooks[allBooks.length - 1] || chapter !== (chapters[chapters.length - 1] ?? 1);

  function goPrevChapter() {
    if (chapter > 1) {
      setChapter(chapter - 1);
    } else {
      const prevBook = allBooks[allBooks.indexOf(book) - 1];
      if (!prevBook) return;
      const prevChapters = getChapters(prevBook);
      setBook(prevBook);
      setChapter(prevChapters[prevChapters.length - 1] ?? 1);
    }
    setVerse(1);
  }

  function goNextChapter() {
    if (chapters.includes(chapter + 1)) {
      setChapter(chapter + 1);
    } else {
      const nextBook = allBooks[allBooks.indexOf(book) + 1];
      if (!nextBook) return;
      setBook(nextBook);
      setChapter(1);
    }
    setVerse(1);
  }

  function openModeRoute(targetMode) {
    if (targetMode === mode) {
      setScreen("main");
      return;
    }
    void navigate(targetMode === "READ" ? "/말씀/읽기" : "/말씀/쓰기", {
      state: { skipChoose: true },
    });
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

  // ReadMain/WriteMain은 "book abbr-chapter-verse" 키의 사전(dict)으로 저장 여부를
  // 체크한다 — 실제 저장 목록(배열, 읽기/쓰기 공통)을 그 모양으로 바꿔서 그대로 넘긴다.
  const savedVerseDict = useMemo(() => {
    const dict = {};
    for (const v of savedVersesList) {
      const abbr = BOOK_ABBREV[v.book] ?? v.book;
      dict[`${abbr}-${v.chapter}-${v.verseFrom}`] = v;
    }
    return dict;
  }, [savedVersesList]);

  function toggleSave(v) {
    const existing = savedVerseDict[`${book}-${chapter}-${v.num}`];
    if (existing) {
      removeSavedVerse(existing.id).catch((err) => {
        console.error("[MobileBible] 구절 저장 취소 실패:", err);
        pushToast("구절 저장 취소에 실패했습니다. 다시 시도해 주세요.", "error");
      });
    } else {
      addSavedVerse({ book: BOOK_MAP[book], chapter, verseFrom: v.num, text: v.text }).catch(
        (err) => {
          console.error("[MobileBible] 구절 저장 실패:", err);
          pushToast("구절 저장에 실패했습니다. 다시 시도해 주세요.", "error");
        },
      );
    }
  }

  function handleSaveGoal(books) {
    return saveGoal(books).catch((err) => {
      pushToast("목표 설정에 실패했습니다. 다시 시도해 주세요.", "error");
      throw err;
    });
  }

  if (!currentUser) {
    return (
      <LoginRequiredModal
        message={`성경 ${mode === "READ" ? "읽기" : "쓰기"}를 이용하려면 로그인해 주세요.`}
        onCancel={() => navigate("/")}
      />
    );
  }

  const modeLabel = mode === "READ" ? "읽기" : "쓰기";

  return (
    <div className="fixed inset-0 bg-white flex flex-col z-10">
      {screen === "choose" && (
        <>
          <TopBar title="성경" onBack={() => navigate("/")} />
          <div className="flex-1 flex flex-col items-center justify-center gap-4 px-8 pb-20">
            <p className="text-sub-tit-3 font-semibold text-grey-9 mb-2">
              오늘 하실 신앙 활동은 무엇인가요?
            </p>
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
            <BibleSourceNotice className="text-center mt-4" />
          </div>
        </>
      )}

      {screen === "main" && (
        <>
          {mode === "READ" && <BibleTutorial />}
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
              savedVerses={savedVerseDict}
              onToggleSave={toggleSave}
              completedChapters={completedChapters}
              setCompletedChapters={setCompletedChapters}
              completedVerses={completedVerses}
              setCompletedVerses={setCompletedVerses}
              onProgressSaved={onProgressSaved}
              onPrevChapter={goPrevChapter}
              onNextChapter={goNextChapter}
              hasPrevChapter={hasPrevChapter}
              hasNextChapter={hasNextChapter}
              onScroll={handleReadScroll}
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
              onPrevChapter={goPrevChapter}
              onNextChapter={goNextChapter}
              hasPrevChapter={hasPrevChapter}
              hasNextChapter={hasNextChapter}
              savedVerses={savedVerseDict}
              onToggleSave={toggleSave}
              onProgressSaved={onProgressSaved}
            />
          )}
        </>
      )}

      {screen === "ranking" && (
        <>
          <TopBar title="랭킹" onBack={() => setScreen("main")} />
          <BibleRankingView
            neighbors={ranking?.neighbors ?? []}
            monthly={ranking?.monthly ?? []}
            total={ranking?.total ?? []}
          />
        </>
      )}

      {screen === "verses" && (
        <>
          <TopBar title="내 구절" onBack={() => setScreen("main")} />
          <BibleVersesView
            mode={mode === "READ" ? "read" : "write"}
            items={savedVersesList}
            onRemove={(id) =>
              removeSavedVerse(id).catch((err) => {
                console.error("[MobileBible] 구절 저장 취소 실패:", err);
                pushToast("구절 저장 취소에 실패했습니다. 다시 시도해 주세요.", "error");
              })
            }
            onSelect={(v) => {
              const abbr = BOOK_ABBREV[v.book] ?? BOOK_ABBREV[v.bookName] ?? book;
              setBook(abbr);
              setChapter(v.chapter);
              if (mode === "WRITE") setVerse(v.verseFrom ?? 1);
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
            completed={completedList}
            config={mode === "READ" ? READ_STATUS_CONFIG : WRITE_STATUS_CONFIG}
            status={status}
            onSaveGoal={handleSaveGoal}
          />
        </>
      )}

      {screen !== "choose" && (
        <FloatingMenu
          mode={mode}
          screen={screen}
          visible={mode === "READ" && screen === "main" ? fabVisible : true}
          onNavigate={(target) => {
            if (target === "mode") openModeRoute(mode === "READ" ? "WRITE" : "READ");
            else if (target === "exit") void navigate("/");
            else setScreen(target);
          }}
        />
      )}

      {sheet === "book" && (
        <BookSheet current={book} onSelect={selectBook} onClose={() => setSheet(null)} />
      )}
      {sheet === "chapter" && (
        <NumberSheet
          title={`${chapterLabel(book)} 선택`}
          count={chapters.length || 1}
          current={chapter}
          onSelect={selectChapter}
          onClose={() => setSheet(null)}
          labelSuffix={chapterLabel(book)}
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
