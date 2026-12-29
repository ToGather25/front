import { useState, useEffect } from "react";
import { BOOK_MAP, OT, NT } from "@/config/bible.config";
import { BOOK_CHAPTER_VERSE_COUNTS } from "@/config/bibleChapterVerseCounts";

const inputCls =
  "border border-grey-3 rounded-xl px-3.5 py-2.5 text-body-5 md:text-body-4 text-grey-10 focus:outline-none focus:border-primary transition-colors";
const labelCls = "block text-body-5 font-semibold text-grey-7 mb-1.5";

const BOOKS = [...OT, ...NT].map((abbr) => BOOK_MAP[abbr]);

/** "요한복음 3:16" 또는 "요한복음 3:16-18"(범위) 형식을 책/장/절(시작~끝)로 분해 — 이
 * 화면이 만드는 형식이 아니면(자유 입력 등) 비워진 채로 시작한다. */
function parse(scripture) {
  const m = scripture?.match(/^(\S+)\s*(\d+):(\d+)(?:-(\d+))?$/);
  if (!m) return { book: BOOKS[0], chapter: "", verseStart: "", verseEnd: "" };
  const [, book, chapter, start, end] = m;
  return {
    book: BOOK_MAP[book] ?? book,
    chapter,
    verseStart: start,
    verseEnd: end ?? start,
  };
}

function compose({ book, chapter, verseStart, verseEnd }) {
  if (!book || !chapter || !verseStart) return "";
  const range = verseEnd && verseEnd !== verseStart ? `${verseStart}-${verseEnd}` : verseStart;
  return `${book} ${chapter}:${range}`;
}

/** 성경 책 → 장 → 절(시작~끝) 선택기. 책을 고르면 그 책의 장 수만큼, 장을 고르면 그
 * 장의 절 수만큼 select 옵션이 생긴다(BOOK_CHAPTER_VERSE_COUNTS 기준 —
 * WorshipSectionEditor.jsx의 ScriptureOrderField와 같은 방식). 존재하는 장/절만 고를
 * 수 있으니 별도 존재 검증이 필요 없다. */
export default function ScriptureRangePicker({ value, onChange }) {
  const [parts, setParts] = useState(() => parse(value));

  // 부모가 값을 외부에서 초기화(예: 모달을 다른 설교로 다시 열 때)하면 따라간다.
  useEffect(() => {
    setParts(parse(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function update(field, v) {
    const next = { ...parts, [field]: v };
    // 책이 바뀌면 장/절 범위 자체가 달라지므로 다시 고르게 한다.
    if (field === "book") {
      next.chapter = "";
      next.verseStart = "";
      next.verseEnd = "";
    }
    // 장이 바뀌면 그 장의 절 범위가 달라지므로 절을 다시 고르게 한다.
    if (field === "chapter") {
      next.verseStart = "";
      next.verseEnd = "";
    }
    // 시작 절을 고르면 일단 끝 절도 같은 값으로 맞춰(단일 절) 바로 유효한 선택이 되게
    // 하고, 범위가 필요하면 끝 절만 더 늘리면 된다.
    if (field === "verseStart") next.verseEnd = v;

    setParts(next);
    onChange(compose(next));
  }

  const chapterCounts = BOOK_CHAPTER_VERSE_COUNTS[parts.book] ?? [];
  const chapterOptions = chapterCounts.map((_, i) => i + 1);
  const verseOptions = parts.chapter
    ? Array.from({ length: chapterCounts[Number(parts.chapter) - 1] ?? 0 }, (_, i) => i + 1)
    : [];
  const verseEndOptions = parts.verseStart
    ? verseOptions.filter((v) => v >= Number(parts.verseStart))
    : [];

  return (
    <div>
      <label className={labelCls}>본문 말씀</label>
      {/* 책 select를 별도 줄로 빼고 장/절은 아래 줄에 나란히 두어, 한 줄에 다 욱여넣을 때
          좁은 화면(모바일)에서 책 select가 눌려 장/절 입력칸과 겹쳐 보이던 문제를 막는다. */}
      <div className="flex flex-col gap-1.5">
        <select
          className={`${inputCls} bg-white px-2 w-full`}
          aria-label="성경 책"
          value={parts.book}
          onChange={(e) => update("book", e.target.value)}
        >
          {BOOKS.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <div className="flex items-center gap-1.5">
          <select
            className={`${inputCls} bg-white px-2 flex-1 min-w-0`}
            aria-label="장"
            value={parts.chapter}
            onChange={(e) => update("chapter", e.target.value)}
          >
            <option value="">장</option>
            {chapterOptions.map((c) => (
              <option key={c} value={c}>
                {c}장
              </option>
            ))}
          </select>
          <select
            className={`${inputCls} bg-white px-2 flex-1 min-w-0`}
            aria-label="시작 절"
            value={parts.verseStart}
            disabled={!parts.chapter}
            onChange={(e) => update("verseStart", e.target.value)}
          >
            <option value="">절</option>
            {verseOptions.map((v) => (
              <option key={v} value={v}>
                {v}절
              </option>
            ))}
          </select>
          <span className="shrink-0 text-grey-5">~</span>
          <select
            className={`${inputCls} bg-white px-2 flex-1 min-w-0`}
            aria-label="끝 절"
            value={parts.verseEnd}
            disabled={!parts.verseStart}
            onChange={(e) => update("verseEnd", e.target.value)}
          >
            <option value="">절</option>
            {verseEndOptions.map((v) => (
              <option key={v} value={v}>
                {v}절
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
}
