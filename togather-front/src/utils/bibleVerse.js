import { BOOK_ABBREV } from "@/config/bible.config";
import bibleData from "@/data/bible.json";

/** "골로새서 3:15-17", "출애굽기 20장 7절"(주보에서 쓰는 표기), 또는 장을 넘나드는
 * "로마서 3장 21절 ~ 4장 2절" 공통 분해 — 알려진 책 이름이 아니면 null. */
function parseScriptureRange(scripture) {
  const m = scripture?.match(
    /^(\S+)\s*(\d+)[:장]\s*(\d+)절?(?:\s*[-~]\s*(?:(\d+)장\s*)?(\d+)절?)?/,
  );
  if (!m) return null;
  const [, book, chapterStr, startStr, endChapterStr, endStr] = m;
  const abbrev = BOOK_ABBREV[book];
  if (!abbrev) return null;
  const chapter = Number(chapterStr);
  const start = Number(startStr);
  return {
    book,
    abbrev,
    chapter,
    start,
    endChapter: endChapterStr ? Number(endChapterStr) : chapter,
    end: endStr ? Number(endStr) : start,
  };
}

/** chapter:start부터 endChapter:end까지(장이 달라도) 실제 존재하는 절들을 순서대로 모은다 —
 * 각 장의 마지막 절 번호는 bibleData에 그 키가 없어지는 지점으로 판단한다. */
function collectVerseRefs(abbrev, chapter, start, endChapter, end) {
  const refs = [];
  let c = chapter;
  let v = start;
  while (c < endChapter || (c === endChapter && v <= end)) {
    const key = `${abbrev}${c}:${v}`;
    if (bibleData[key] === undefined) {
      if (c >= endChapter) break;
      c += 1;
      v = 1;
      continue;
    }
    refs.push({ chapter: c, verse: v, key });
    v += 1;
  }
  return refs;
}

/** 범위(-17절 / ~4장 2절)가 없으면 한 절만, 있으면 모든 절을 이어 붙여 본문을 찾는다. */
export function lookupVerseText(scripture) {
  const range = parseScriptureRange(scripture);
  if (!range) return null;
  const { abbrev, chapter, start, endChapter, end } = range;
  const verses = collectVerseRefs(abbrev, chapter, start, endChapter, end).map((r) =>
    bibleData[r.key].trim(),
  );
  return verses.length ? verses.join(" ") : null;
}

/** 등록된 본문 범위(예: "로마서 8:28-30") 안에서 절 하나를 무작위로 골라, 그 절 하나만의
 * 참조 문구("로마서 8:29")를 돌려준다 — 실제 본문은 lookupVerseText로 다시 찾으면 된다.
 * 범위가 아니라 한 절만 등록돼 있으면 고를 것도 없이 그 절 그대로 돌려준다. 파싱 실패나
 * 범위 안에 실제 본문이 하나도 없으면 null. */
export function pickRandomVerse(scripture) {
  const range = parseScriptureRange(scripture);
  if (!range) return null;
  const { book, abbrev, chapter, start, endChapter, end } = range;
  const refs = collectVerseRefs(abbrev, chapter, start, endChapter, end);
  if (refs.length === 0) return null;
  const picked = refs[Math.floor(Math.random() * refs.length)];
  return `${book} ${picked.chapter}:${picked.verse}`;
}

/** "출애굽기 20장 7절" 같은 문구에서 성경 읽기 화면으로 이동할 book/chapter를 뽑아낸다 — 알려진
 * 책 이름이 아니면(오타, 책 이름 없음 등) null을 반환해 링크를 걸지 않는다. */
export function parseScriptureRef(text) {
  const m = text?.match(/^(\S+)\s*(\d+)\s*장/);
  if (!m || !BOOK_ABBREV[m[1]]) return null;
  return { book: m[1], chapter: Number(m[2]) };
}
