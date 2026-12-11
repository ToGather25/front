import { useState, useEffect, useRef, useMemo } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/contexts/auth";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import { useToast } from "@/contexts/ToastContext";
import bibleData from "@/data/bible.json";
import BibleSidebar from "@/components/bible/BibleSidebar";
import BibleSourceNotice from "@/components/bible/BibleSourceNotice";
import { BOOK_MAP, BOOK_ABBREV, OT, NT, BIBLE_WRITE_SIDEBAR_MENUS } from "@/config/bible.config";
import { getBibleProgress, updateBibleProgress, updateBiblePosition } from "@/services/bibleService";
import { useBibleLibrary } from "@/hooks/useBibleLibrary";
import BibleRankingView from "@/components/bible/BibleRankingView";
import BibleVersesView from "@/components/bible/BibleVersesView";
import BibleStatusView from "@/components/bible/BibleStatusView";
import MobileBible from "@/components/bible/MobileBible";

// ── 유틸 ───────────────────────────────────────────────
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
    if (m) arr.push({ verse: Number(m[1]), text: text.trim() });
  }
  return arr.sort((a, b) => a.verse - b.verse);
}

// 필사용 textarea는 글자 위에 그대로 덧쓰는 효과라 커서가 항상 "입력한 글자 다음"에
// 있어야 한다 — 다른 곳을 눌렀다 돌아오거나 글자 중간을 클릭하면 브라우저가 커서를
// 앞/중간으로 옮겨버려서, 그 상태로 지우기를 눌러도 끝 글자가 지워지지 않는다.
function snapCaretToEnd(e) {
  const len = e.target.value.length;
  e.target.setSelectionRange(len, len);
}

// ── 책 선택 모달 ───────────────────────────────────────
function BookModal({ current, onSelect, onClose }) {
  const [tab, setTab] = useState(OT.includes(current) ? "OT" : "NT");
  const list = tab === "OT" ? OT : NT;
  return (
    <div
      className="fixed inset-0 bg-black/40 z-50 flex items-center justify-center p-6"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl shadow-xl w-[92vw] max-w-[var(--size-480)] max-h-[70vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-bluegrey-3">
          <span className="text-sub-tit-4 font-semibold text-grey-12">성경 선택</span>
          <button onClick={onClose} className="text-grey-6 hover:text-grey-12">
            <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                strokeWidth={2}
                d="M6 18L18 6M6 6l12 12"
              />
            </svg>
          </button>
        </div>
        <div className="flex border-b border-bluegrey-3">
          {["OT", "NT"].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`flex-1 py-3 text-body-4 font-medium transition-colors ${tab === t ? "text-blue-8 border-b-2 border-blue-8" : "text-grey-6 hover:text-grey-9"}`}
            >
              {t === "OT" ? "구약" : "신약"}
            </button>
          ))}
        </div>
        <div className="overflow-y-auto p-4 grid grid-cols-4 gap-2">
          {list.map((abbr) => (
            <button
              key={abbr}
              onClick={() => onSelect(abbr)}
              className={`py-2 px-3 rounded-lg text-body-4 transition-colors ${current === abbr ? "bg-blue-8 text-white font-semibold" : "hover:bg-bluegrey-1 text-grey-9"}`}
            >
              {BOOK_MAP[abbr]}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}

const WRITE_STATUS_CONFIG = {
  totalLabel: "작성한 구절 수 총합",
  monthVerseLabel: "이번달 쓰기 구절수",
};

// ── 사이드바 메뉴 아이콘 ────────────────────────────────
const MENU_ICON = {
  성경쓰기: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16.862 4.487l1.687-1.688a1.875 1.875 0 112.652 2.652L10.582 16.07a4.5 4.5 0 01-1.897 1.13L6 18l.8-2.685a4.5 4.5 0 011.13-1.897l8.932-8.931zm0 0L19.5 7.125"
      />
    </svg>
  ),
  랭킹: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16 8v8m-4-5v5m-4-2v2m-2 4h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
      />
    </svg>
  ),
  "내 구절": (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
      />
    </svg>
  ),
  "내 현황": (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z"
      />
    </svg>
  ),
};

export default function BibleWrite() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [activeMenu, setActiveMenu] = useState("성경쓰기");
  const [bookModalOpen, setBookModalOpen] = useState(false);
  const [selectedBook, setSelectedBook] = useState(BOOK_ABBREV[state?.book] ?? state?.book ?? "창");
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [selectedVerse, setSelectedVerse] = useState(1);
  const [typed, setTyped] = useState("");
  const [isCorrect, setIsCorrect] = useState(null);
  const [completedVerses, setCompletedVerses] = useState([]);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [fontSize, setFontSize] = useState("medium");
  const [fontSizeOpen, setFontSizeOpen] = useState(false);
  const [chapterOpen, setChapterOpen] = useState(false);
  const [verseOpen, setVerseOpen] = useState(false);
  const fontSizeBtnRef = useRef(null);
  const chapterBtnRef = useRef(null);
  const verseBtnRef = useRef(null);

  // 드롭다운을 트리거 버튼의 relative 부모가 아니라 body에 포털로 띄운다 — 툴바가
  // overflow-x-auto라 overflow-y도 auto로 묶여(overflow-x/y 불일치 시 둘 다 auto가
  // 되는 스펙 규칙) top-full로 띄운 패널이 그 안에서 잘려 클릭해도 안 보였다
  // (BibleRead.jsx와 동일한 문제/해결).
  const dropdownPosition = (ref, align = "left") => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return { position: "fixed", top: 0, left: 0 };
    return {
      position: "fixed",
      top: r.bottom + 8,
      ...(align === "left" ? { left: r.left } : { right: window.innerWidth - r.right }),
    };
  };
  const { savedVerses, status, ranking, addSavedVerse, removeSavedVerse, saveGoal, refreshStatus } =
    useBibleLibrary("WRITE", !!currentUser);
  const pushToast = useToast();

  useEffect(() => {
    if (state?.book) {
      setSelectedBook(BOOK_ABBREV[state.book] ?? state.book);
      setActiveMenu("성경쓰기");
      setSelectedChapter(1);
      setSelectedVerse(1);
    }
  }, [state]);

  // 책/장/절이 바뀔 때 기본적으로 1(절)/1(장)로 리셋하는 효과들이 아래에 있다 — 서버에서
  // 복원한 위치가 그 리셋에 덮어써지지 않도록, "지금 이 값으로 가는 중"을 여기 적어두고
  // 각 리셋 효과가 이 목표와 일치하면 리셋을 건너뛰게 한다(목표에 다 도달하면 비운다).
  const pendingPositionRef = useRef(null);
  // 서버의 마지막 위치를 받아오기 전까지는 위치 저장 effect가 기본값(창 1장 1절 등)으로
  // 서버 값을 덮어쓰면 안 된다 — 계정이 바뀌면 이전 계정 기준의 "복원 완료"가 새 계정에
  // 그대로 남지 않게 매번 false로 되돌린다.
  const [positionRestored, setPositionRestored] = useState(false);

  // 서버 완료 기록·마지막 위치 복원 — book은 서버와 selectedBook 둘 다 약어를 쓴다.
  useEffect(() => {
    if (!currentUser) return;
    setPositionRestored(false);
    let cancelled = false;
    getBibleProgress("WRITE")
      .then(({ completed, lastPosition }) => {
        if (cancelled) return;
        setCompletedVerses(
          (completed ?? []).map(({ book, chapter, verse }) => ({
            key: `${book}-${chapter}-${verse}`,
            bookName: BOOK_MAP[book] ?? book,
            bookAbbr: book,
            chapter,
            verse,
            text: getVerses(book, chapter).find((v) => v.verse === verse)?.text ?? "",
          })),
        );
        if (!state?.book && lastPosition?.book) {
          const target = {
            book: lastPosition.book,
            chapter: lastPosition.chapter || 1,
            verse: lastPosition.verse || 1,
          };
          pendingPositionRef.current = target;
          setSelectedBook(target.book);
          setSelectedChapter(target.chapter);
          setSelectedVerse(target.verse);
        }
        setPositionRestored(true);
      })
      // 복원 실패 시 positionRestored를 true로 두지 않는다 — 안 그러면 아래 위치 저장
      // effect가 "복원 끝났다"고 오인해 기본값으로 서버의 실제 마지막 위치를 덮어쓸 수
      // 있다(네트워크 일시 오류일 뿐 실제 위치가 사라진 게 아님).
      .catch((err) => console.error("[BibleWrite] 진도 조회 실패:", err));
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !positionRestored) return;
    updateBiblePosition("WRITE", {
      book: selectedBook,
      chapter: selectedChapter,
      verse: selectedVerse,
    }).catch((err) => console.error("[BibleWrite] 위치 저장 실패:", err));
  }, [currentUser, positionRestored, selectedBook, selectedChapter, selectedVerse]);

  const chapters = useMemo(() => getChapters(selectedBook), [selectedBook]);
  const verses = useMemo(
    () => getVerses(selectedBook, selectedChapter),
    [selectedBook, selectedChapter],
  );
  const currentVerse = verses.find((v) => v.verse === selectedVerse);
  const targetText = currentVerse?.text ?? "";

  const currentVerseIdx = verses.findIndex((v) => v.verse === selectedVerse);
  const prevVerses = verses.slice(Math.max(0, currentVerseIdx - 3), currentVerseIdx);
  const nextVerses = verses.slice(currentVerseIdx + 1, currentVerseIdx + 6);
  const nextVerse = nextVerses[0] ?? null;
  const isLastVerse = currentVerseIdx === verses.length - 1;

  const goNextChapter = () => {
    const nextChapterIdx = chapters.indexOf(selectedChapter) + 1;
    if (nextChapterIdx < chapters.length) {
      setSelectedChapter(chapters[nextChapterIdx]);
    } else {
      const allBooks = [...OT, ...NT];
      const nextBookIdx = allBooks.indexOf(selectedBook) + 1;
      if (nextBookIdx < allBooks.length) setSelectedBook(allBooks[nextBookIdx]);
    }
  };

  const textareaRef = useRef(null);

  useEffect(() => {
    const pending = pendingPositionRef.current;
    if (pending && pending.book === selectedBook) return;
    setSelectedChapter(1);
    setSelectedVerse(1);
    setTyped("");
    setIsCorrect(null);
  }, [selectedBook]);

  useEffect(() => {
    const pending = pendingPositionRef.current;
    if (pending && pending.book === selectedBook && pending.chapter === selectedChapter) return;
    setSelectedVerse(1);
    setTyped("");
    setIsCorrect(null);
  }, [selectedChapter]);

  useEffect(() => {
    const pending = pendingPositionRef.current;
    if (
      pending &&
      pending.book === selectedBook &&
      pending.chapter === selectedChapter &&
      pending.verse === selectedVerse
    ) {
      pendingPositionRef.current = null;
      return;
    }
    setTyped("");
    setIsCorrect(null);
  }, [selectedVerse]);

  useEffect(() => {
    if (isCorrect !== true || isLastVerse) return;
    const t = setTimeout(() => {
      setSelectedVerse(nextVerse.verse);
    }, 700);
    return () => clearTimeout(t);
  }, [isCorrect, isLastVerse, nextVerse]);

  const handleTyping = (e) => {
    const val = e.target.value;
    if (val.length > targetText.length) return;
    setTyped(val);
    if (val.length === 0) {
      setIsCorrect(null);
      return;
    }
    if (val === targetText) {
      setIsCorrect(true);
      const key = `${selectedBook}-${selectedChapter}-${selectedVerse}`;
      const alreadyCompleted = completedVerses.some((v) => v.key === key);
      setCompletedVerses((prev) => {
        if (alreadyCompleted) return prev;
        return [
          ...prev,
          {
            key,
            bookName: BOOK_MAP[selectedBook],
            bookAbbr: selectedBook,
            chapter: selectedChapter,
            verse: selectedVerse,
            text: targetText,
          },
        ];
      });
      if (!alreadyCompleted) {
        updateBibleProgress("WRITE", {
          book: selectedBook,
          chapter: selectedChapter,
          verse: selectedVerse,
          completed: true,
        })
          .then(refreshStatus)
          .catch((err) => {
            console.error("[BibleWrite] 진도 저장 실패:", err);
            pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
            setCompletedVerses((prev) => prev.filter((v) => v.key !== key));
          });
      }
    } else {
      setIsCorrect(null);
    }
  };

  const isDone = isCorrect === true;

  const savedCurrentVerse = savedVerses.find(
    (v) =>
      v.book === BOOK_MAP[selectedBook] &&
      v.chapter === selectedChapter &&
      v.verseFrom === selectedVerse &&
      (v.verseTo == null || v.verseTo === selectedVerse),
  );

  function toggleSaveCurrentVerse() {
    if (savedCurrentVerse) {
      removeSavedVerse(savedCurrentVerse.id).catch((err) => {
        console.error("[BibleWrite] 구절 저장 취소 실패:", err);
        pushToast("구절 저장 취소에 실패했습니다. 다시 시도해 주세요.", "error");
      });
    } else {
      addSavedVerse({
        book: BOOK_MAP[selectedBook],
        chapter: selectedChapter,
        verseFrom: selectedVerse,
        text: targetText,
      }).catch((err) => {
        console.error("[BibleWrite] 구절 저장 실패:", err);
        pushToast("구절 저장에 실패했습니다. 다시 시도해 주세요.", "error");
      });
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
        message="성경 쓰기를 이용하려면 로그인해 주세요."
        onCancel={() => navigate("/")}
      />
    );
  }

  return (
    <>
      <div className="md:hidden">
        <MobileBible mode="WRITE" />
      </div>
      <div className="hidden md:flex h-screen">
      {/* 공통 사이드바 */}
      <BibleSidebar
        sidebarOpen={sidebarOpen}
        onToggle={() => setSidebarOpen((v) => !v)}
        menus={BIBLE_WRITE_SIDEBAR_MENUS}
        menuIcons={MENU_ICON}
        activeMenu={activeMenu}
        onMenuChange={setActiveMenu}
        switchTo={{ to: "/말씀/읽기", label: "읽기로 전환" }}
      />

      {/* Main */}
      <div className="flex-1 flex flex-col overflow-hidden">
        {/* Top Bar — 성경쓰기 메뉴에서만 표시 */}
        {activeMenu === "성경쓰기" && (
          <div className="shrink-0 flex items-center gap-3 px-6 pt-3 md:pt-0 md:h-[var(--size-60)] md:border-b md:border-bluegrey-3 bg-white overflow-x-auto">
            {/* 글씨 크기 */}
            <div className="relative shrink-0">
              <button
                ref={fontSizeBtnRef}
                onClick={() => {
                  setFontSizeOpen((v) => !v);
                  setChapterOpen(false);
                  setVerseOpen(false);
                }}
                className="h-9 px-4 rounded-full bg-grey-2 hover:bg-grey-3 transition-colors text-grey-8"
              >
                <span className="text-body-5 font-bold mb-1.5 mr-0.5">가</span>
                <span className="text-body-3 font-semibold mt-0.5">가</span>
              </button>
              {fontSizeOpen &&
                createPortal(
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setFontSizeOpen(false)} />
                    <div
                      className="z-20 bg-grey-1 rounded-2xl p-5 shadow-lg w-72"
                      style={dropdownPosition(fontSizeBtnRef, "left")}
                    >
                      <p className="text-body-3 font-semibold text-grey-10 mb-4">글씨 크기</p>
                      <div className="flex gap-3">
                        {[
                          { key: "small", label: "작게", gaSize: "text-caption" },
                          { key: "medium", label: "보통", gaSize: "text-body-1" },
                          { key: "large", label: "크게", gaSize: "text-sub-tit-2" },
                        ].map(({ key, label, gaSize }) => (
                          <button
                            key={key}
                            onClick={() => {
                              setFontSize(key);
                              setFontSizeOpen(false);
                            }}
                            className={`flex-1 flex flex-col items-center justify-center gap-2 py-5 rounded-xl border-2 transition-colors ${
                              fontSize === key
                                ? "bg-primary border-primary text-white"
                                : "bg-white border-bluegrey-3 text-grey-9 hover:border-blue-5"
                            }`}
                          >
                            <span className={`${gaSize} font-medium leading-none`}>가</span>
                            <span className="text-body-5">{label}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </>,
                  document.body,
                )}
            </div>

            <div className="flex-1 min-w-4" />

            {/* 책 선택 */}
            <button
              onClick={() => {
                setBookModalOpen(true);
                setChapterOpen(false);
                setVerseOpen(false);
                setFontSizeOpen(false);
              }}
              className="px-4 py-2 rounded-full border border-bluegrey-3 text-body-4 text-grey-8 hover:border-blue-5 transition-colors shrink-0 whitespace-nowrap"
            >
              {BOOK_MAP[selectedBook]}
            </button>

            {/* 장 선택 */}
            <div className="relative shrink-0">
              <button
                ref={chapterBtnRef}
                onClick={() => {
                  setChapterOpen((v) => !v);
                  setVerseOpen(false);
                  setFontSizeOpen(false);
                }}
                className="px-4 py-2 rounded-full border border-bluegrey-3 text-body-4 text-grey-8 hover:border-blue-5 transition-colors min-w-[var(--size-52)] text-center whitespace-nowrap"
              >
                {selectedChapter}
                {BOOK_MAP[selectedBook] === "시편" ? "편" : "장"}
              </button>
              {chapterOpen &&
                createPortal(
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setChapterOpen(false)} />
                    <div
                      className="z-20 bg-white rounded-2xl shadow-xl p-4 w-48 max-h-64 overflow-y-auto"
                      style={dropdownPosition(chapterBtnRef, "right")}
                    >
                      <div className="grid grid-cols-5 gap-1">
                        {chapters.map((c) => (
                          <button
                            key={c}
                            onClick={() => {
                              setSelectedChapter(c);
                              setChapterOpen(false);
                            }}
                            className={`py-2 rounded-lg text-body-4 transition-colors ${selectedChapter === c ? "bg-primary text-white font-semibold" : "hover:bg-grey-1 text-grey-8"}`}
                          >
                            {c}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>,
                  document.body,
                )}
            </div>

            {/* 절 선택 */}
            <div className="relative shrink-0">
              <button
                ref={verseBtnRef}
                onClick={() => {
                  setVerseOpen((v) => !v);
                  setChapterOpen(false);
                  setFontSizeOpen(false);
                }}
                className="px-4 py-2 rounded-full border border-bluegrey-3 text-body-4 text-grey-8 hover:border-blue-5 transition-colors min-w-[var(--size-52)] text-center whitespace-nowrap"
              >
                {selectedVerse}절
              </button>
              {verseOpen &&
                createPortal(
                  <>
                    <div className="fixed inset-0 z-10" onClick={() => setVerseOpen(false)} />
                    <div
                      className="z-20 bg-white rounded-2xl shadow-xl p-4 w-48 max-h-64 overflow-y-auto"
                      style={dropdownPosition(verseBtnRef, "right")}
                    >
                      <div className="grid grid-cols-5 gap-1">
                        {verses.map(({ verse }) => (
                          <button
                            key={verse}
                            onClick={() => {
                              setSelectedVerse(verse);
                              setVerseOpen(false);
                            }}
                            className={`py-2 rounded-lg text-body-4 transition-colors ${selectedVerse === verse ? "bg-primary text-white font-semibold" : "hover:bg-grey-1 text-grey-8"}`}
                          >
                            {verse}
                          </button>
                        ))}
                      </div>
                    </div>
                  </>,
                  document.body,
                )}
            </div>

            {/* 검색 */}
            <div className="flex items-center gap-2 px-4 py-2 border border-bluegrey-3 rounded-full w-56 shrink-0 focus-within:border-primary transition-colors">
              <svg
                className="w-4 h-4 shrink-0 text-bluegrey-8"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                viewBox="0 0 24 24"
              >
                <circle cx="11" cy="11" r="8" />
                <path strokeLinecap="round" d="m21 21-4.35-4.35" />
              </svg>
              <input
                className="flex-1 outline-none text-body-4 text-grey-8 placeholder:text-grey-5 bg-transparent"
                placeholder="검색할 내용을 입력하세요."
              />
            </div>
          </div>
        )}

        {/* 콘텐츠 분기 */}
        {activeMenu === "성경쓰기" &&
          (() => {
            const fontSizeClass =
              fontSize === "large"
                ? "text-bible-write-lg"
                : fontSize === "small"
                  ? "text-bible-write-sm"
                  : "text-bible-write-md";
            const chapterDone = completedVerses.filter(
              (v) => v.bookAbbr === selectedBook && v.chapter === selectedChapter,
            ).length;
            const chapterProgress = verses.length > 0 ? (chapterDone / verses.length) * 100 : 0;
            return (
              <div className="flex-1 flex flex-col overflow-hidden relative">
                <style>{`
                @keyframes verseSlideUp { from { opacity:0; transform:translateY(var(--size-16)); } to { opacity:1; transform:translateY(0); } }
              `}</style>

                {/* 장 전체 진행률 바 */}
                <div className="shrink-0 px-4 md:px-10 pt-4 pb-2 flex items-center gap-3">
                  <div className="flex-1 relative h-1.5 bg-grey-2 rounded-full">
                    <div
                      className="absolute left-0 top-0 h-full bg-primary rounded-full transition-all duration-500"
                      style={{ width: `${chapterProgress}%` }}
                    />
                  </div>
                  <span className="text-caption text-grey-5 shrink-0">
                    {chapterDone} / {verses.length}절
                  </span>
                </div>

                {/* 이전 절들 */}
                <div className="flex-[1] relative flex flex-col justify-end pb-6 overflow-hidden">
                  <div className="absolute inset-x-0 top-0 h-3/4 bg-gradient-to-b from-white to-transparent pointer-events-none z-10" />
                  <div className="flex flex-col gap-4 px-4 md:px-16">
                    {prevVerses.map((v, i) => {
                      const opacity = 0.2 + (i / Math.max(prevVerses.length, 1)) * 0.45;
                      return (
                        <div
                          key={v.verse}
                          className="flex items-start gap-3 select-none"
                          style={{ opacity }}
                        >
                          <svg
                            className="w-3.5 h-3.5 text-blue-4 shrink-0 mt-1"
                            fill="currentColor"
                            viewBox="0 0 24 24"
                          >
                            <path
                              fillRule="evenodd"
                              d="M2.25 12c0-5.385 4.365-9.75 9.75-9.75s9.75 4.365 9.75 9.75-4.365 9.75-9.75 9.75S2.25 17.385 2.25 12zm13.36-1.814a.75.75 0 10-1.22-.872l-3.236 4.53L9.53 12.22a.75.75 0 00-1.06 1.06l2.25 2.25a.75.75 0 001.14-.094l3.75-5.25z"
                              clipRule="evenodd"
                            />
                          </svg>
                          <p className="text-body-2 text-grey-8 leading-relaxed line-clamp-2">
                            <span className="text-caption mr-2 align-[0.1em]">{v.verse}</span>
                            {v.text}
                          </p>
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* 구분선 */}
                <div className="shrink-0 mx-16 h-px bg-grey-2" />

                {/* 현재 절 */}
                <div
                  key={`${selectedChapter}-${selectedVerse}`}
                  className="shrink-0 px-4 md:px-16 py-10 cursor-text"
                  style={{ animation: "verseSlideUp 0.35s ease-out both" }}
                  onClick={() => !isDone && textareaRef.current?.focus()}
                >
                  <div className="flex items-start justify-between gap-2 mb-5">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-caption font-semibold text-primary tracking-wide">
                        {BOOK_MAP[selectedBook]} {selectedChapter}
                        {BOOK_MAP[selectedBook] === "시편" ? "편" : "장"} {selectedVerse}절
                      </span>
                      {isDone && (
                        <>
                          <span className="w-1 h-1 rounded-full bg-grey-3 inline-block" />
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              setTyped("");
                              setIsCorrect(null);
                              textareaRef.current?.focus();
                            }}
                            className="text-caption text-grey-4 hover:text-grey-7 transition-colors"
                          >
                            다시 쓰기
                          </button>
                        </>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleSaveCurrentVerse();
                      }}
                      aria-label="구절 저장"
                      aria-pressed={!!savedCurrentVerse}
                      className="shrink-0 transition-colors"
                    >
                      <svg
                        className={`w-5 h-5 transition-colors ${savedCurrentVerse ? "text-red-400" : "text-grey-5 hover:text-red-400"}`}
                        fill={savedCurrentVerse ? "currentColor" : "none"}
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={2}
                          d="M21 8.25c0-2.485-2.099-4.5-4.688-4.5-1.935 0-3.597 1.126-4.312 2.733-.715-1.607-2.377-2.733-4.313-2.733C5.1 3.75 3 5.765 3 8.25c0 7.22 9 12 9 12s9-4.78 9-12z"
                        />
                      </svg>
                    </button>
                  </div>

                  <div className="relative">
                    <div
                      className={`${fontSizeClass} whitespace-pre-wrap tracking-wide select-none leading-relaxed`}
                    >
                      {targetText.split("").map((char, i) => {
                        if (i < typed.length) {
                          return (
                            <span
                              key={i}
                              className={typed[i] === char ? "text-grey-12" : "text-red-400"}
                            >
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
                        onChange={handleTyping}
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
                </div>

                {/* 구분선 */}
                <div className="shrink-0 mx-16 h-px bg-grey-2" />

                {/* 다음 절들 */}
                <div className="flex-[2] relative flex flex-col justify-start pt-6 overflow-hidden">
                  <div className="absolute inset-x-0 bottom-0 h-3/4 bg-gradient-to-t from-white to-transparent pointer-events-none z-10" />
                  <div className="flex flex-col gap-4 px-4 md:px-16">
                    {nextVerses.map((v, i) => {
                      const opacity = 0.5 - (i / Math.max(nextVerses.length, 1)) * 0.35;
                      return (
                        <p
                          key={v.verse}
                          className="text-body-2 text-grey-5 leading-relaxed line-clamp-2 select-none"
                          style={{ opacity }}
                        >
                          <span className="text-grey-3 text-caption mr-1.5 align-[0.1em]">{v.verse}</span>
                          {v.text}
                        </p>
                      );
                    })}
                  </div>
                </div>

                {/* 하단 바 */}
                <div className="shrink-0 border-t border-bluegrey-3 h-20 flex items-center justify-between px-4 md:px-10 bg-white">
                  <p className="text-body-4 text-grey-8 font-medium">
                    오늘 쓴 절 수 : {completedVerses.length}절
                  </p>
                  <BibleSourceNotice className="hidden md:block text-right" />
                </div>

                {/* 다음 장으로 버튼 */}
                {isDone && isLastVerse && (
                  <button
                    onClick={goNextChapter}
                    className="absolute bottom-20 right-8 flex items-center gap-2 px-5 py-3 bg-primary text-white text-body-3 font-semibold rounded-2xl shadow-lg hover:bg-blue-8 transition-colors"
                  >
                    다음 장으로
                    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path
                        strokeLinecap="round"
                        strokeLinejoin="round"
                        strokeWidth={2}
                        d="M9 5l7 7-7 7"
                      />
                    </svg>
                  </button>
                )}
              </div>
            );
          })()}

        {activeMenu === "랭킹" && (
          <BibleRankingView
            neighbors={ranking?.neighbors ?? []}
            monthly={ranking?.monthly ?? []}
            total={ranking?.total ?? []}
            unit="구절"
          />
        )}
        {activeMenu === "내 구절" && (
          <BibleVersesView
            mode="write"
            items={savedVerses}
            onRemove={(id) =>
              removeSavedVerse(id).catch((err) => {
                console.error("[BibleWrite] 구절 저장 취소 실패:", err);
                pushToast("구절 저장 취소에 실패했습니다. 다시 시도해 주세요.", "error");
              })
            }
            onSelect={(v) => {
              setSelectedBook(BOOK_ABBREV[v.book] ?? v.book);
              setSelectedChapter(v.chapter);
              setSelectedVerse(v.verseFrom);
              setActiveMenu("성경쓰기");
            }}
          />
        )}
        {activeMenu === "내 현황" && (
          <BibleStatusView
            completed={completedVerses.map((v) => ({
              book: v.bookAbbr,
              chapter: v.chapter,
              verse: v.verse,
            }))}
            config={WRITE_STATUS_CONFIG}
            mode="write"
            status={status}
            onSaveGoal={handleSaveGoal}
          />
        )}
      </div>

      {bookModalOpen && (
        <BookModal
          current={selectedBook}
          onSelect={(abbr) => {
            setSelectedBook(abbr);
            setBookModalOpen(false);
          }}
          onClose={() => setBookModalOpen(false)}
        />
      )}
      </div>
    </>
  );
}
