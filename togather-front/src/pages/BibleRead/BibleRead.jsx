import { useState, useMemo, useEffect, useRef, useCallback } from "react";
import { createPortal } from "react-dom";
import { Link, useLocation, useNavigate } from "react-router";
import { useAuth } from "@/contexts/auth";
import LoginRequiredModal from "@/components/common/LoginRequiredModal";
import { useToast } from "@/contexts/ToastContext";
import BibleTutorial from "@/components/bible/BibleTutorial";
import BibleSourceNotice from "@/components/bible/BibleSourceNotice";
import { saveLastPosition } from "@/utils/bibleReadingProgress";
import { getBibleProgress, updateBibleProgress, updateBiblePosition } from "@/services/bibleService";
import { useBibleLibrary } from "@/hooks/useBibleLibrary";
import bibleData from "@/data/bible.json";
import BibleSidebar from "@/components/bible/BibleSidebar";
import { BOOK_MAP, BOOK_ABBREV, OT, NT, BIBLE_READ_SIDEBAR_MENUS } from "@/config/bible.config";
import BibleRankingView from "@/components/bible/BibleRankingView";
import BibleVersesView from "@/components/bible/BibleVersesView";
import BibleStatusView from "@/components/bible/BibleStatusView";
import MobileBible from "@/components/bible/MobileBible";
import EmptyState from "@/components/common/EmptyState";
import IcoSearch from "@/assets/web-icon/search-grey.svg";
import IcoBellAlert from "@/assets/mob-icon/bell-alert.svg";

// 성경 전체 검색 (키워드 → [{book, chapter, num, text}])
function searchBible(query) {
  if (!query.trim()) return [];
  const q = query.trim().toLowerCase();
  return Object.entries(bibleData)
    .filter(([, text]) => text.toLowerCase().includes(q))
    .slice(0, 30)
    .map(([key, text]) => {
      const [ref, num] = key.split(":");
      const abbr = ref.replace(/\d+$/, "");
      const ch = parseInt(ref.replace(abbr, ""));
      return {
        abbr,
        book: BOOK_MAP[abbr] ?? abbr,
        chapter: ch,
        num: parseInt(num),
        text: text.trim(),
      };
    });
}

function highlight(text, query) {
  if (!query.trim()) return text;
  const parts = text.split(new RegExp(`(${query.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")})`, "gi"));
  return parts.map((p, i) =>
    p.toLowerCase() === query.toLowerCase() ? (
      <mark key={i} className="bg-yellow-200 text-grey-11 rounded-sm px-px">
        {p}
      </mark>
    ) : (
      p
    ),
  );
}

function getVerses(book, chapter) {
  const abbrev = BOOK_ABBREV[book];
  if (!abbrev) return [];
  const prefix = `${abbrev}${chapter}:`;
  return Object.entries(bibleData)
    .filter(([key]) => key.startsWith(prefix))
    .map(([key, text]) => ({ num: parseInt(key.split(":")[1]), text: text.trim() }))
    .sort((a, b) => a.num - b.num);
}

function getChapters(bookFullName) {
  const abbr = BOOK_ABBREV[bookFullName];
  if (!abbr) return [];
  const re = new RegExp(`^${abbr}(\\d+):\\d+$`);
  const set = new Set();
  for (const key of Object.keys(bibleData)) {
    const m = key.match(re);
    if (m) set.add(Number(m[1]));
  }
  return [...set].sort((a, b) => a - b);
}

const READ_STATUS_CONFIG = {
  totalLabel: "읽은 구절 수 총합",
  monthVerseLabel: "이번달 읽은 구절수",
};

// ── 사이드바 메뉴 아이콘 ────────────────────────────────
const MENU_ICON = {
  성경읽기: (
    <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeWidth={2}
        d="M12 6.042A8.967 8.967 0 006 3.75c-1.052 0-2.062.18-3 .512v14.25A8.987 8.987 0 016 18c2.305 0 4.408.867 6 2.292m0-14.25a8.966 8.966 0 016-2.292c1.052 0 2.062.18 3 .512v14.25A8.987 8.987 0 0118 18a8.967 8.967 0 00-6 2.292m0-14.25v14.25"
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

export default function BibleRead() {
  const { currentUser } = useAuth();
  const navigate = useNavigate();
  const { state } = useLocation();
  const [activeMenu, setActiveMenu] = useState("성경읽기");
  const [selectedBook, setSelectedBook] = useState(state?.book ?? "창세기");
  const [chapter, setChapter] = useState(state?.chapter ?? 1);
  const [checkedVerses, setCheckedVerses] = useState({});
  const { savedVerses, status, ranking, addSavedVerse, removeSavedVerse, saveGoal, refreshStatus } =
    useBibleLibrary("READ", !!currentUser);
  const pushToast = useToast();
  const [bookOpen, setBookOpen] = useState(false);
  const [bookTab, setBookTab] = useState("OT");
  const [chapterOpen, setChapterOpen] = useState(false);
  const [fontSize, setFontSize] = useState("medium");
  const [fontSizeOpen, setFontSizeOpen] = useState(false);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [lastChapterModal, setLastChapterModal] = useState(false);
  const clickTimers = useRef({});
  const fontSizeBtnRef = useRef(null);
  const bookBtnRef = useRef(null);
  const chapterBtnRef = useRef(null);

  // 드롭다운을 트리거 버튼의 relative 부모가 아니라 body에 포털로 띄운다 — 툴바가
  // overflow-x-auto라 overflow-y도 auto로 묶여(overflow-x/y 불일치 시 둘 다 auto가
  // 되는 스펙 규칙) top-full로 띄운 패널이 그 안에서 잘려 클릭해도 안 보였었다.
  const dropdownPosition = (ref, align = "left") => {
    const r = ref.current?.getBoundingClientRect();
    if (!r) return { position: "fixed", top: 0, left: 0 };
    return {
      position: "fixed",
      top: r.bottom + 8,
      ...(align === "left" ? { left: r.left } : { right: window.innerWidth - r.right }),
    };
  };

  useEffect(() => {
    if (state?.book) {
      setSelectedBook(state.book);
      setActiveMenu("성경읽기");
      setChapter(state.chapter ?? 1);
      setCheckedVerses({});
    }
  }, [state]);

  // completedChapters: null이면 아직 서버에서 완료 기록을 못 받아온 상태 — 그동안은
  // 체크 상태를 함부로 건드리지 않는다(아래 effect들이 null을 가드로 쓴다).
  const [completedChapters, setCompletedChapters] = useState(null);
  // 구절 하나씩 체크한 기록(verse>=1) — 장 전체 완료(verse=0, "전체 선택")와는 별도로 쌓인다.
  const [completedVerses, setCompletedVerses] = useState(new Set());
  // "내 현황" 책별 진행률·상세 팝업에 그대로 넘길 원본 완료 기록(서버 응답 그대로, book은 약어).
  const [completedList, setCompletedList] = useState([]);

  // 체크/해제가 성공하면 완료 기록(책별 진행률의 원본)과 전체 현황(status)을 함께
  // 갱신한다 — 안 하면 "내 현황" 탭이 다시 들어오기 전까지 체크 결과를 못 보여준다.
  const applyCompletedEntry = useCallback((book, chapterNum, verseNum, completed) => {
    setCompletedList((prev) => {
      const filtered = prev.filter(
        (c) => !(c.book === book && c.chapter === chapterNum && (c.verse || 0) === verseNum),
      );
      return completed ? [...filtered, { book, chapter: chapterNum, verse: verseNum }] : filtered;
    });
    refreshStatus();
  }, [refreshStatus]);

  // 서버의 마지막 위치를 받아오기 전까지는 위치 저장 effect가 기본값(창세기 1장 등)으로
  // 서버 값을 덮어쓰면 안 된다 — 계정이 바뀌면(로그아웃 후 다른 계정 로그인) 이전 계정
  // 기준의 "복원 완료"가 새 계정에 그대로 남지 않게 매번 false로 되돌린다.
  const [positionRestored, setPositionRestored] = useState(false);

  useEffect(() => {
    if (!currentUser) return;
    setPositionRestored(false);
    let cancelled = false;
    getBibleProgress("READ")
      .then(({ completed, lastPosition }) => {
        if (cancelled) return;
        // 서버는 book을 bible.json 약어(예: "창")로 주고받는다 — 화면 state는 전체 이름을 쓴다.
        const list = completed ?? [];
        setCompletedList(list);
        setCompletedChapters(
          new Set(
            list.filter((c) => !c.verse).map((c) => `${BOOK_MAP[c.book] ?? c.book}-${c.chapter}`),
          ),
        );
        setCompletedVerses(
          new Set(
            list
              .filter((c) => c.verse)
              .map((c) => `${BOOK_MAP[c.book] ?? c.book}-${c.chapter}-${c.verse}`),
          ),
        );
        // state로 특정 장이 지정된 경우(검색/다른 화면에서 이동)는 그 위치를 우선한다 —
        // 서버의 마지막 위치로는 덮어쓰지 않는다.
        if (!state?.book && lastPosition?.book) {
          setSelectedBook(BOOK_MAP[lastPosition.book] ?? lastPosition.book);
          setChapter(lastPosition.chapter || 1);
        }
        setPositionRestored(true);
      })
      .catch(() => {
        if (cancelled) return;
        setCompletedChapters(new Set());
        // 복원 실패 시 positionRestored를 true로 두지 않는다 — 안 그러면 아래 위치
        // 저장 effect가 "복원 끝났다"고 오인해 기본값으로 서버의 실제 마지막 위치를
        // 덮어쓸 수 있다(네트워크 일시 오류일 뿐 실제 위치가 사라진 게 아님).
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentUser]);

  useEffect(() => {
    if (!currentUser || !positionRestored) return;
    saveLastPosition(selectedBook, chapter);
    updateBiblePosition("READ", { book: BOOK_ABBREV[selectedBook] ?? selectedBook, chapter }).catch(
      (err) => console.error("[BibleRead] 위치 저장 실패:", err),
    );
  }, [currentUser, positionRestored, selectedBook, chapter]);

  const verses = getVerses(selectedBook, chapter);
  const chapters = useMemo(() => getChapters(selectedBook), [selectedBook]);

  const allChecked = verses.length > 0 && verses.every((_, idx) => !!checkedVerses[idx]);

  // 장을 옮기면 이미 완료 기록이 있는 장/구절인지 확인해 체크 상태를 복원한다.
  useEffect(() => {
    if (completedChapters === null) return;
    if (completedChapters.has(`${selectedBook}-${chapter}`)) {
      const all = {};
      verses.forEach((_, idx) => {
        all[idx] = true;
      });
      setCheckedVerses(all);
      return;
    }
    const restored = {};
    verses.forEach((v, idx) => {
      if (completedVerses.has(`${selectedBook}-${chapter}-${v.num}`)) restored[idx] = true;
    });
    setCheckedVerses(restored);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [completedChapters, completedVerses, selectedBook, chapter]);

  // 전체 선택/해제로 장이 완료·취소될 때만 서버에 저장한다(완료 기록과 다를 때만).
  useEffect(() => {
    if (!currentUser || completedChapters === null) return;
    const key = `${selectedBook}-${chapter}`;
    if (completedChapters.has(key) === allChecked) return;
    updateBibleProgress("READ", {
      book: BOOK_ABBREV[selectedBook] ?? selectedBook,
      chapter,
      completed: allChecked,
    })
      .then(() => {
        setCompletedChapters((prev) => {
          const next = new Set(prev);
          if (allChecked) next.add(key);
          else next.delete(key);
          return next;
        });
        applyCompletedEntry(BOOK_ABBREV[selectedBook] ?? selectedBook, chapter, 0, allChecked);
      })
      .catch((err) => {
        console.error("[BibleRead] 진도 저장 실패:", err);
        pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
        toggleCheckAll();
      });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [allChecked]);

  const toggleVerse = useCallback(
    (idx) => {
      const num = verses[idx]?.num;
      const next = !checkedVerses[idx];
      setCheckedVerses((prev) => ({ ...prev, [idx]: next }));
      if (!currentUser || num == null) return;
      const book = BOOK_ABBREV[selectedBook] ?? selectedBook;
      updateBibleProgress("READ", { book, chapter, verse: num, completed: next })
        .then(() => {
          setCompletedVerses((prev) => {
            const key = `${selectedBook}-${chapter}-${num}`;
            const set = new Set(prev);
            if (next) set.add(key);
            else set.delete(key);
            return set;
          });
          applyCompletedEntry(book, chapter, num, next);
        })
        .catch((err) => {
          console.error("[BibleRead] 구절 읽음 저장 실패:", err);
          pushToast("진도 저장에 실패했습니다. 다시 시도해 주세요.", "error");
          setCheckedVerses((prev) => ({ ...prev, [idx]: !next }));
        });
    },
    [verses, checkedVerses, currentUser, selectedBook, chapter, applyCompletedEntry, pushToast],
  );

  const toggleCheckAll = () => {
    if (allChecked) {
      setCheckedVerses({});
    } else {
      const all = {};
      verses.forEach((_, idx) => {
        all[idx] = true;
      });
      setCheckedVerses(all);
    }
  };

  const goNextChapter = () => {
    const nextIdx = chapters.indexOf(chapter) + 1;
    if (nextIdx < chapters.length) {
      setChapter(chapters[nextIdx]);
    } else {
      const allBooks = [...OT, ...NT].map((a) => BOOK_MAP[a]);
      const nextBookIdx = allBooks.indexOf(selectedBook) + 1;
      if (nextBookIdx < allBooks.length) {
        setSelectedBook(allBooks[nextBookIdx]);
        setChapter(1);
      } else {
        setLastChapterModal(true);
        return;
      }
    }
    setCheckedVerses({});
  };

  const goPrevChapter = () => {
    const prevIdx = chapters.indexOf(chapter) - 1;
    if (prevIdx >= 0) {
      setChapter(chapters[prevIdx]);
    } else {
      const allBooks = [...OT, ...NT].map((a) => BOOK_MAP[a]);
      const prevBookIdx = allBooks.indexOf(selectedBook) - 1;
      if (prevBookIdx >= 0) {
        const prevBook = allBooks[prevBookIdx];
        setSelectedBook(prevBook);
        const prevChapters = getChapters(prevBook);
        setChapter(prevChapters[prevChapters.length - 1] ?? 1);
      }
    }
    setCheckedVerses({});
  };

  const searchResults = useMemo(() => searchBible(searchQuery), [searchQuery]);

  const findSavedVerse = useCallback(
    (num) =>
      savedVerses.find(
        (v) =>
          v.book === selectedBook &&
          v.chapter === chapter &&
          v.verseFrom === num &&
          (v.verseTo == null || v.verseTo === num),
      ),
    [savedVerses, selectedBook, chapter],
  );

  const toggleSave = useCallback(
    (verse) => {
      const existing = findSavedVerse(verse.num);
      if (existing) {
        removeSavedVerse(existing.id).catch((err) => {
          console.error("[BibleRead] 구절 저장 취소 실패:", err);
          pushToast("구절 저장 취소에 실패했습니다. 다시 시도해 주세요.", "error");
        });
      } else {
        addSavedVerse({ book: selectedBook, chapter, verseFrom: verse.num, text: verse.text }).catch(
          (err) => {
            console.error("[BibleRead] 구절 저장 실패:", err);
            pushToast("구절 저장에 실패했습니다. 다시 시도해 주세요.", "error");
          },
        );
      }
    },
    [findSavedVerse, removeSavedVerse, addSavedVerse, selectedBook, chapter, pushToast],
  );

  const handleSaveGoal = useCallback(
    (books) =>
      saveGoal(books).catch((err) => {
        pushToast("목표 설정에 실패했습니다. 다시 시도해 주세요.", "error");
        throw err;
      }),
    [saveGoal, pushToast],
  );

  // 더블클릭 좋아요: 구절을 빠르게 두 번 누르면 하트 토글
  const handleVerseClick = useCallback(
    (verse, idx) => {
      if (clickTimers.current[idx]) {
        clearTimeout(clickTimers.current[idx]);
        delete clickTimers.current[idx];
        // 더블클릭
        toggleSave(verse);
      } else {
        clickTimers.current[idx] = setTimeout(() => {
          delete clickTimers.current[idx];
          // 싱글클릭
          toggleVerse(idx);
        }, 220);
      }
    },
    [toggleSave, toggleVerse],
  );

  if (!currentUser) {
    return (
      <LoginRequiredModal
        message="성경 읽기를 이용하려면 로그인해 주세요."
        onCancel={() => navigate("/")}
      />
    );
  }

  return (
    <>
      <div className="md:hidden">
        <MobileBible mode="READ" />
      </div>
      <div className="hidden md:flex h-screen">
        {/* 모바일은 자체 "읽기/쓰기 선택" 화면을 먼저 보여주므로(MobileBible.jsx), 튜토리얼도
            그 화면을 거쳐 실제 읽기 화면에 들어간 뒤(screen==="main")에 뜬다. 데스크톱은
            선택 화면 없이 바로 본문이라 여기서 바로 띄운다. */}
        <BibleTutorial />
        {/* 공통 사이드바 */}
        <BibleSidebar
          sidebarOpen={sidebarOpen}
          onToggle={() => setSidebarOpen((v) => !v)}
          menus={BIBLE_READ_SIDEBAR_MENUS}
          menuIcons={MENU_ICON}
          activeMenu={activeMenu}
          onMenuChange={setActiveMenu}
          switchTo={{ to: "/말씀/쓰기", label: "쓰기로 전환" }}
        />

        {/* Main */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Top Bar — 성경읽기 메뉴에서만 표시 */}
          {activeMenu === "성경읽기" && (
            <div className="shrink-0 flex items-center gap-3 px-6 pt-3 md:pt-0 md:h-[var(--size-60)] md:border-b md:border-bluegrey-3 bg-white overflow-x-auto">
              {/* 글씨 크기 */}
              <div className="relative shrink-0">
                <button
                  ref={fontSizeBtnRef}
                  onClick={() => {
                    setFontSizeOpen((v) => !v);
                    setBookOpen(false);
                    setChapterOpen(false);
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

              {/* 전체 선택 */}
              <button
                onClick={toggleCheckAll}
                className={`h-9 shrink-0 flex items-center gap-1.5 px-4 rounded-full text-body-4 border transition-colors ${
                  allChecked
                    ? "bg-primary border-primary text-white"
                    : "border-bluegrey-3 text-grey-7 hover:border-blue-5"
                }`}
              >
                <svg className="w-3.5 h-3.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z"
                  />
                </svg>
                {allChecked ? "전체 해제" : "전체 선택"}
              </button>

              {/* 다음 장으로 */}
              {allChecked && (
                <button
                  onClick={goNextChapter}
                  className="h-9 shrink-0 flex items-center gap-1.5 px-4 rounded-full bg-blue-7 text-white text-body-4 font-medium hover:bg-blue-8 transition-colors"
                >
                  다음 장으로
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              )}

              <div className="flex-1 min-w-4" />

              {/* 책 선택 */}
              <div className="relative shrink-0">
                <button
                  ref={bookBtnRef}
                  onClick={() => {
                    setBookOpen((v) => !v);
                    setChapterOpen(false);
                    setFontSizeOpen(false);
                    setBookTab(OT.includes(BOOK_ABBREV[selectedBook]) ? "OT" : "NT");
                  }}
                  className="px-4 py-2 rounded-full border border-bluegrey-3 text-body-4 text-grey-8 hover:border-blue-5 transition-colors whitespace-nowrap"
                >
                  {selectedBook}
                </button>
                {bookOpen &&
                  createPortal(
                    <>
                      <div className="fixed inset-0 z-10" onClick={() => setBookOpen(false)} />
                      <div
                        className="z-20 bg-white rounded-2xl shadow-xl p-5 w-[92vw] max-w-[var(--size-500)]"
                        style={dropdownPosition(bookBtnRef, "right")}
                      >
                        <div className="flex justify-start gap-2 mb-4">
                          {["OT", "NT"].map((t) => (
                            <button
                              key={t}
                              onClick={() => setBookTab(t)}
                              className={`px-5 py-2 rounded-full text-body-4 font-medium transition-colors ${
                                bookTab === t
                                  ? "bg-primary text-white"
                                  : "border border-bluegrey-3 text-grey-8 hover:border-blue-5"
                              }`}
                            >
                              {t === "OT" ? "구약" : "신약"}
                            </button>
                          ))}
                        </div>
                        <div className="grid grid-cols-5 sm:grid-cols-7 gap-2">
                          {(bookTab === "OT" ? OT : NT).map((abbr) => {
                            const fullName = BOOK_MAP[abbr];
                            const isSelected = selectedBook === fullName;
                            return (
                              <button
                                key={abbr}
                                onClick={() => {
                                  setSelectedBook(fullName);
                                  setChapter(1);
                                  setCheckedVerses({});
                                  setBookOpen(false);
                                }}
                                className={`flex flex-col items-center py-2 px-1 rounded-xl border-2 transition-colors ${
                                  isSelected
                                    ? "border-primary"
                                    : "border-bluegrey-3 hover:border-blue-4"
                                }`}
                              >
                                <span className="text-body-3 font-bold text-grey-10">{abbr}</span>
                                <span className="text-[length:var(--size-10)] text-grey-6 mt-0.5 truncate w-full text-center">
                                  {fullName}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </>,
                    document.body,
                  )}
              </div>

              {/* 장 선택 */}
              <div className="relative shrink-0">
                <button
                  ref={chapterBtnRef}
                  onClick={() => {
                    setChapterOpen((v) => !v);
                    setBookOpen(false);
                    setFontSizeOpen(false);
                  }}
                  className="px-4 py-2 rounded-full border border-bluegrey-3 text-body-4 text-grey-8 hover:border-blue-5 transition-colors min-w-[var(--size-52)] text-center whitespace-nowrap"
                >
                  {chapter}
                  {selectedBook === "시편" ? "편" : "장"}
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
                          {chapters.map((ch) => (
                            <button
                              key={ch}
                              onClick={() => {
                                setChapter(ch);
                                setCheckedVerses({});
                                setChapterOpen(false);
                              }}
                              className={`py-2 rounded-lg text-body-4 transition-colors ${
                                chapter === ch
                                  ? "bg-primary text-white font-semibold"
                                  : "hover:bg-grey-1 text-grey-8"
                              }`}
                            >
                              {ch}
                            </button>
                          ))}
                        </div>
                      </div>
                    </>,
                    document.body,
                  )}
              </div>

              {/* 장 이동 < > */}
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={goPrevChapter}
                  className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full border border-bluegrey-3 text-grey-7 hover:border-blue-5 hover:text-blue-7 transition-colors"
                  title="이전 장"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M15 19l-7-7 7-7"
                    />
                  </svg>
                </button>
                <button
                  onClick={goNextChapter}
                  className="w-8 h-8 shrink-0 flex items-center justify-center rounded-full border border-bluegrey-3 text-grey-7 hover:border-blue-5 hover:text-blue-7 transition-colors"
                  title="다음 장"
                >
                  <svg
                    className="w-3.5 h-3.5"
                    fill="none"
                    stroke="currentColor"
                    viewBox="0 0 24 24"
                  >
                    <path
                      strokeLinecap="round"
                      strokeLinejoin="round"
                      strokeWidth={2}
                      d="M9 5l7 7-7 7"
                    />
                  </svg>
                </button>
              </div>

              {/* 검색 — 클릭 시 오른쪽 사이드 모달 오픈 */}
              <button
                onClick={() => setSearchOpen(true)}
                className="flex items-center gap-2 px-4 py-2 border border-bluegrey-3 rounded-full w-56 shrink-0 text-left hover:border-blue-4 focus:border-primary outline-none transition-colors"
              >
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
                <span className="text-body-4 text-grey-5">검색할 내용을 입력하세요.</span>
              </button>
            </div>
          )}

          {/* 콘텐츠 분기 */}
          {activeMenu === "성경읽기" && (
            <div className="flex-1 overflow-y-auto px-6 py-6 flex flex-col">
              <div className="flex-1 flex flex-col gap-1">
                {verses.map(({ num, text }, idx) => {
                  const isSaved = !!findSavedVerse(num);
                  return (
                    <div
                      key={idx}
                      onClick={() => handleVerseClick({ num, text }, idx)}
                      className={`flex items-start gap-3 py-2 px-3 rounded-lg cursor-pointer select-none hover:bg-grey-1 transition-colors ${
                        checkedVerses[idx] ? "bg-blue-1" : ""
                      }`}
                      title="한 번 클릭: 읽음 표시 | 두 번 클릭: 좋아요"
                    >
                      <input
                        type="checkbox"
                        checked={!!checkedVerses[idx]}
                        onChange={() => toggleVerse(idx)}
                        onClick={(e) => e.stopPropagation()}
                        className="mt-1 shrink-0 accent-primary"
                      />
                      <span
                        className={`flex-1 ${
                          fontSize === "large"
                            ? "text-bible-read-lg"
                            : fontSize === "small"
                              ? "text-bible-read-sm"
                              : "text-bible-read-md"
                        } ${checkedVerses[idx] ? "text-blue-7" : "text-grey-9"}`}
                      >
                        {num} {text}
                      </span>
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          toggleSave({ num, text });
                        }}
                        className="ml-auto shrink-0 transition-colors"
                      >
                        <svg
                          className={`w-4 h-4 transition-colors ${isSaved ? "text-red-400 fill-red-400" : "text-grey-5 hover:text-red-400"}`}
                          fill={isSaved ? "currentColor" : "none"}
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
                  );
                })}
              </div>
              <BibleSourceNotice className="mt-8 mb-2 text-center" />
            </div>
          )}

          {activeMenu === "랭킹" && (
            <BibleRankingView
              neighbors={ranking?.neighbors ?? []}
              monthly={ranking?.monthly ?? []}
              total={ranking?.total ?? []}
              unit="절"
            />
          )}
          {activeMenu === "내 구절" && (
            <BibleVersesView
              mode="read"
              items={savedVerses}
              onRemove={(id) =>
                removeSavedVerse(id).catch((err) => {
                  console.error("[BibleRead] 구절 저장 취소 실패:", err);
                  pushToast("구절 저장 취소에 실패했습니다. 다시 시도해 주세요.", "error");
                })
              }
              onSelect={(v) => {
                setSelectedBook(v.book);
                setChapter(v.chapter);
                setCheckedVerses({});
                setActiveMenu("성경읽기");
              }}
            />
          )}
          {activeMenu === "내 현황" && (
            <BibleStatusView
              completed={completedList}
              config={READ_STATUS_CONFIG}
              mode="read"
              status={status}
              onSaveGoal={handleSaveGoal}
            />
          )}
        </div>
      </div>

      {/* ── 검색 사이드 모달 (우측에서 슬라이드인) ── */}
      {searchOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40"
          onClick={() => {
            setSearchOpen(false);
            setSearchQuery("");
          }}
        />
      )}
      <div
        className={`fixed top-0 right-0 h-full w-80 bg-white shadow-2xl z-50 flex flex-col transition-transform duration-300 ${
          searchOpen ? "translate-x-0" : "translate-x-full"
        }`}
      >
        <div className="flex items-center gap-2 px-4 py-3 border-b border-bluegrey-3">
          <button
            onClick={() => {
              setSearchOpen(false);
              setSearchQuery("");
            }}
            className="text-grey-5 hover:text-grey-9 text-lg leading-none shrink-0"
          >
            ✕
          </button>
          <div className="flex-1 flex items-center gap-2 border border-bluegrey-3 rounded-xl px-3 py-1.5">
            <img src={IcoSearch} className="w-4 h-4 shrink-0" alt="" />
            <input
              autoFocus={searchOpen}
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="성경 구절 검색..."
              className="flex-1 outline-none text-body-4 text-grey-9 placeholder:text-grey-5 bg-transparent"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="text-grey-4 hover:text-grey-7 text-sm leading-none"
              >
                ✕
              </button>
            )}
          </div>
        </div>
        <div className="flex-1 overflow-y-auto">
          {!searchQuery.trim() && (
            <p className="px-4 py-8 text-body-4 text-grey-5 text-center">
              찾고자 하는 성경 구절을 입력하세요.
            </p>
          )}
          {searchQuery.trim() && searchResults.length === 0 && (
            <EmptyState message="검색 결과가 없습니다." className="border-none" />
          )}
          {searchResults.map((r, i) => (
            <button
              key={i}
              onClick={() => {
                setSelectedBook(r.book);
                setChapter(r.chapter);
                setCheckedVerses({});
                setSearchOpen(false);
                setSearchQuery("");
                setActiveMenu("성경읽기");
              }}
              className="w-full text-left px-4 py-3.5 border-b border-bluegrey-1 hover:bg-blue-1 transition-colors"
            >
              <p className="text-body-5 text-blue-6 font-medium mb-1">
                {r.book} {r.chapter}:{r.num}
              </p>
              <p className="text-body-4 text-grey-8 leading-relaxed line-clamp-3">
                {highlight(r.text, searchQuery)}
              </p>
            </button>
          ))}
        </div>
      </div>

      {/* ── 마지막 장 모달 ── */}
      {lastChapterModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50">
          <div className="bg-white rounded-2xl shadow-xl px-8 py-8 text-center max-w-xs w-full mx-4">
            <img src={IcoBellAlert} className="w-12 h-12 mx-auto mb-4" alt="" />
            <h3 className="text-sub-tit-4 font-bold text-grey-11 mb-2">마지막 장입니다!</h3>
            <p className="text-body-4 text-grey-6 mb-6">성경의 마지막에 도달했습니다.</p>
            <button
              onClick={() => setLastChapterModal(false)}
              className="w-full py-2.5 bg-blue-7 text-white rounded-xl text-body-3 font-semibold hover:bg-blue-8 transition-colors"
            >
              확인
            </button>
          </div>
        </div>
      )}
    </>
  );
}
