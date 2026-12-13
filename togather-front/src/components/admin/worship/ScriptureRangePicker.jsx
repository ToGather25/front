import { useState, useEffect, useRef } from "react";
import { BOOK_MAP, BOOK_ABBREV, OT, NT } from "@/config/bible.config";
import bibleData from "@/data/bible.json";
import { useToast } from "@/contexts/ToastContext";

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

/** bible.json에 해당 키가 실제로 있는지만 가볍게 확인(장/절 상한표가 따로 없어 존재
 * 여부만 검사) — 오타로 없는 장/절을 고르는 걸 막기 위한 보조 안내일 뿐 강제 차단은 아니다. */
function exists({ book, chapter, verseStart }) {
  if (!book || !chapter || !verseStart) return true;
  const abbrev = BOOK_ABBREV[book];
  return Boolean(bibleData[`${abbrev}${chapter}:${verseStart}`]);
}

/** 성경 책 → 장 → 절(시작~끝) 선택기. 장수/절수 상한 검증 데이터가 없어 숫자 입력은
 * 자유롭게 받되, 제출용 존재 확인만 가볍게 보여준다. */
export default function ScriptureRangePicker({ value, onChange }) {
  const pushToast = useToast();
  const [parts, setParts] = useState(() => parse(value));
  const wasNotFoundRef = useRef(false);

  // 부모가 값을 외부에서 초기화(예: 모달을 다른 설교로 다시 열 때)하면 따라간다.
  useEffect(() => {
    setParts(parse(value));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  function update(field, v) {
    const next = { ...parts, [field]: v };
    setParts(next);
    onChange(compose(next));

    const notFound = next.verseStart && !exists(next);
    if (notFound && !wasNotFoundRef.current) {
      pushToast("해당 장/절을 찾을 수 없습니다. 다시 확인해 주세요.", "error");
    }
    wasNotFoundRef.current = notFound;
  }

  return (
    <div>
      <label className={labelCls}>본문 말씀</label>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_auto_auto_auto] gap-1.5 items-center">
        <select
          className={`${inputCls} bg-white px-2`}
          value={parts.book}
          onChange={(e) => update("book", e.target.value)}
        >
          {BOOKS.map((b) => (
            <option key={b}>{b}</option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          className={`${inputCls} w-20 px-2`}
          placeholder="장"
          value={parts.chapter}
          onChange={(e) => update("chapter", e.target.value)}
        />
        <span className="text-grey-5">:</span>
        <input
          type="number"
          min="1"
          className={`${inputCls} w-20 px-2`}
          placeholder="절"
          value={parts.verseStart}
          onChange={(e) => update("verseStart", e.target.value)}
        />
        <div className="flex items-center gap-1">
          <span className="text-grey-5">~</span>
          <input
            type="number"
            min="1"
            className={`${inputCls} w-20 px-2`}
            placeholder="끝"
            value={parts.verseEnd}
            onChange={(e) => update("verseEnd", e.target.value)}
          />
        </div>
      </div>
    </div>
  );
}
